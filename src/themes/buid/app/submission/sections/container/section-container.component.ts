import {
  AsyncPipe,
  NgClass,
  NgComponentOutlet,
} from '@angular/common';
import { Component } from '@angular/core';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

import { AlertComponent } from '../../../../../../app/shared/alert/alert.component';
import { SubmissionSectionContainerComponent as BaseSubmissionSectionContainerComponent } from '../../../../../../app/submission/sections/container/section-container.component';
import { SectionsDirective } from '../../../../../../app/submission/sections/sections.directive';
import { BuidThesisEmbargoSectionComponent } from '../thesis-embargo/thesis-embargo-section.component';

/**
 * BUID themed submission section container.
 *
 * The thesis/dissertation process replaces the standard item-level access
 * condition form with the BUID embargo selector. All other sections keep the
 * default component.
 */
@Component({
  selector: 'ds-submission-section-container',
  templateUrl: '../../../../../../app/submission/sections/container/section-container.component.html',
  styleUrls: ['../../../../../../app/submission/sections/container/section-container.component.scss'],
  imports: [
    AlertComponent,
    AsyncPipe,
    NgClass,
    NgComponentOutlet,
    NgbAccordionModule,
    SectionsDirective,
    TranslateModule,
  ],
})
export class SubmissionSectionContainerComponent extends BaseSubmissionSectionContainerComponent {

  override getSectionContent(): any {
    if (this.sectionData && this.sectionData.id === 'thesisAccessConditions') {
      return BuidThesisEmbargoSectionComponent;
    }
    return super.getSectionContent();
  }
}
