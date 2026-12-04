import { DatePipe } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  Inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPatchOperationPathCombiner } from '@dspace/core/json-patch/builder/json-patch-operation-path-combiner';
import { JsonPatchOperationsBuilder } from '@dspace/core/json-patch/builder/json-patch-operations-builder';
import { WorkspaceitemSectionAccessesObject } from '@dspace/core/submission/models/workspaceitem-section-accesses.model';
import { TranslateModule } from '@ngx-translate/core';
import {
  Observable,
  of,
  Subscription,
} from 'rxjs';

import { AlertComponent } from '../../../../../../app/shared/alert/alert.component';
import { SectionAccessesService } from '../../../../../../app/submission/sections/accesses/section-accesses.service';
import { SectionDataObject } from '../../../../../../app/submission/sections/models/section-data.model';
import { SectionModelComponent } from '../../../../../../app/submission/sections/models/section.model';
import { SectionsService } from '../../../../../../app/submission/sections/sections.service';
import { SubmissionService } from '../../../../../../app/submission/submission.service';

const MIN_EMBARGO_MONTHS = 6;
const MAX_EMBARGO_MONTHS = 36;

/**
 * Reviewer control for the thesis/dissertation embargo.
 *
 * The reviewer selects a standard period (6, 12 or 18 months) or a custom end
 * date. The start date is calculated from "today", because the embargo starts
 * on the date the library approves the item. The reviewer should make this
 * selection immediately before approving.
 */
@Component({
  selector: 'ds-buid-thesis-embargo-section',
  templateUrl: './thesis-embargo-section.component.html',
  styleUrls: ['./thesis-embargo-section.component.scss'],
  imports: [
    AlertComponent,
    DatePipe,
    FormsModule,
    TranslateModule,
  ],
})
export class BuidThesisEmbargoSectionComponent extends SectionModelComponent {

  public selectedPeriod: '6' | '12' | '18' | 'custom' = '6';

  public customDate: string;

  public computedDate: string;

  public minDate: string;

  public maxDate: string;

  public invalidDate = false;

  private readonly today = startOfDay(new Date());

  private pathCombiner: JsonPatchOperationPathCombiner;

  private subs: Subscription[] = [];

  private initialized = false;

  constructor(
    @Inject('collectionIdProvider') collectionId: string,
    @Inject('sectionDataProvider') sectionData: SectionDataObject,
    @Inject('submissionIdProvider') submissionId: string,
    private accessesService: SectionAccessesService,
    private operationsBuilder: JsonPatchOperationsBuilder,
    private submissionService: SubmissionService,
    private cdr: ChangeDetectorRef,
    protected sectionService: SectionsService,
  ) {
    super(collectionId, sectionData, submissionId);
  }

  protected onSectionInit(): void {
    this.pathCombiner = new JsonPatchOperationPathCombiner('sections', this.sectionData.id);
    this.minDate = toIsoDate(addMonths(this.today, MIN_EMBARGO_MONTHS));
    this.maxDate = toIsoDate(addMonths(this.today, MAX_EMBARGO_MONTHS));

    this.subs.push(
      this.accessesService.getAccessesData(this.submissionId, this.sectionData.id).subscribe((data) => {
        if (!data) {
          return;
        }

        const embargo = (data.accessConditions || []).find((condition) => condition.name === 'embargo');

        if (!this.initialized) {
          this.initialized = true;
          if (embargo && embargo.startDate) {
            this.setSelectionFromDate(embargo.startDate);
          } else {
            this.selectedPeriod = '6';
            this.applyMonths(6);
          }
        } else if (embargo && embargo.startDate && this.computedDate !== embargo.startDate) {
          this.setSelectionFromDate(embargo.startDate);
        }

        this.cdr.markForCheck();
      }),
    );
  }

  protected getSectionStatus(): Observable<boolean> {
    // A default 6-month period is applied as soon as the section loads, so the
    // section is always complete unless the reviewer has chosen an invalid date.
    return of(!this.invalidDate);
  }

  protected onSectionDestroy(): void {
    this.subs.forEach((subscription) => subscription.unsubscribe());
  }

  public onPeriodChange(period: string): void {
    this.selectedPeriod = period as '6' | '12' | '18' | 'custom';
    this.invalidDate = false;

    if (period === 'custom') {
      this.customDate = this.computedDate;
      return;
    }

    this.applyMonths(Number(period));
  }

  public onCustomDateChange(): void {
    if (!this.customDate) {
      return;
    }

    if (this.customDate < this.minDate || this.customDate > this.maxDate) {
      this.invalidDate = true;
      return;
    }

    this.invalidDate = false;
    this.applyDate(this.customDate);
  }

  private applyMonths(months: number): void {
    this.applyDate(toIsoDate(addMonths(this.today, months)));
  }

  private applyDate(date: string): void {
    this.computedDate = date;
    this.operationsBuilder.add(
      this.pathCombiner.getPath('accessConditions'),
      [{ name: 'embargo', startDate: date }],
      true,
    );
    this.submissionService.dispatchSaveSection(this.submissionId, this.sectionData.id);
    this.cdr.markForCheck();
  }

  private setSelectionFromDate(date: string): void {
    this.computedDate = date;
    this.customDate = date;

    const preset = ['6', '12', '18']
      .find((months) => date === toIsoDate(addMonths(this.today, Number(months))));

    this.selectedPeriod = (preset as '6' | '12' | '18') || 'custom';
  }
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  return startOfDay(result);
}

function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
