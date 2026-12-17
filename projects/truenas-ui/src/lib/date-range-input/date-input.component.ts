import { A11yModule } from '@angular/cdk/a11y';
import type { OverlayRef, ConnectedPosition } from '@angular/cdk/overlay';
import { Overlay } from '@angular/cdk/overlay';
import { OverlayModule } from '@angular/cdk/overlay';
import { TemplatePortal, PortalModule } from '@angular/cdk/portal';
import type { ElementRef, OnInit, TemplateRef, OnDestroy } from '@angular/core';
import { ViewContainerRef, ChangeDetectionStrategy } from '@angular/core';
import { Component, input, forwardRef, signal, computed, viewChild, inject } from '@angular/core';
import type { ControlValueAccessor} from '@angular/forms';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { TnCalendarComponent } from '../calendar/calendar.component';
import { TnInputDirective } from '../input/input.directive';
import { TnTestIdDirective, type TnTestIdValue } from '../test-id';

@Component({
  selector: 'tn-date-input',
  standalone: true,
  imports: [TnInputDirective, TnCalendarComponent, OverlayModule, PortalModule, A11yModule, TnTestIdDirective],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TnDateInputComponent),
      multi: true
    }
  ],
  templateUrl: './date-input.component.html',
  styleUrl: './date-input.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    'class': 'tn-date-input',
    // Escape only, and deliberately HERE rather than beside the segments' own
    // keydown binding — see `onHostKeydown`.
    '(keydown)': 'onHostKeydown($event)'
  }
})
export class TnDateInputComponent implements ControlValueAccessor, OnInit, OnDestroy {
  overlay = inject(Overlay);
  viewContainerRef = inject(ViewContainerRef);

  disabled = input<boolean>(false);
  placeholder = input<string>('Select date');
  /**
   * Earliest and latest day the calendar offers, inclusive of their own day; days outside
   * are disabled. They limit the calendar only: a date typed into the segments is not
   * checked, so a form that must reject one needs its own validator.
   */
  min = input<Date | undefined>(undefined);
  max = input<Date | undefined>(undefined);
  /** Days the calendar offers; a day it returns `false` for is disabled. Calendar only, as `min`/`max`. */
  dateFilter = input<((date: Date) => boolean) | undefined>(undefined);
  /**
   * Test-id applied to the date-input container. Rendered under whichever attribute name
   * is configured via `TN_TEST_ATTR` (default `data-testid`).
   */
  testId = input<TnTestIdValue>(undefined);

  private formDisabled = signal<boolean>(false);
  isDisabled = computed(() => this.disabled() || this.formDisabled());

  monthRef = viewChild.required<ElementRef<HTMLInputElement>>('monthInput');
  dayRef = viewChild.required<ElementRef<HTMLInputElement>>('dayInput');
  yearRef = viewChild.required<ElementRef<HTMLInputElement>>('yearInput');
  calendarTemplate = viewChild.required<TemplateRef<unknown>>('calendarTemplate');
  wrapperEl = viewChild.required<ElementRef<HTMLDivElement>>('wrapper');

  private overlayRef?: OverlayRef;
  private portal?: TemplatePortal;
  isOpen = signal<boolean>(false);

  private onChange = (_value: Date | null) => {};
  private onTouched = () => {};

  value = signal<Date | null>(null);
  
  // Individual segment signals
  month = signal<string>('');
  day = signal<string>('');
  year = signal<string>('');

  ngOnInit() {
    // Initialize display values
    this.updateDisplayValues();
  }

  ngOnDestroy(): void {
    this.close();
  }

  // ControlValueAccessor implementation
  writeValue(value: Date | null): void {
    this.value.set(value);
    this.updateDisplayValues();
  }

  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn as () => void;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  // Segment event handlers
  onSegmentFocus(_segment: 'month' | 'day' | 'year'): void {
    // Focus handling
  }

  onSegmentBlur(_segment: 'month' | 'day' | 'year'): void {
    this.onTouched();
    // Only validate and update when we have complete values
    const month = this.monthRef()?.nativeElement?.value || '';
    const day = this.dayRef()?.nativeElement?.value || '';
    const year = this.yearRef()?.nativeElement?.value || '';

    // Only try to create a date if all segments have some value
    if (month && day && year && year.length === 4) {
      this.updateDateFromSegments();
    }
  }

  onSegmentKeydown(event: KeyboardEvent, segment: 'month' | 'day' | 'year'): void {
    const inp = event.target as HTMLInputElement;

    // Handle navigation between segments
    if (event.key === 'ArrowRight') {
      if (inp.selectionStart === inp.value.length) {
        event.preventDefault();
        this.focusNextSegment(segment);
      }
    } else if (event.key === 'ArrowLeft') {
      if (inp.selectionStart === 0) {
        event.preventDefault();
        this.focusPrevSegment(segment);
      }
    } else if (event.key === 'Backspace') {
      if (inp.value === '' || inp.selectionStart === 0) {
        event.preventDefault();
        this.focusPrevSegment(segment);
      }
    }
  }

  onDateSelected(date: Date): void {
    this.updateDate(date);
    // Close calendar after single date selection
    this.close();
  }

  private updateDate(date: Date | null): void {
    this.value.set(date);
    this.updateDisplayValues();
    this.onChange(date);
  }

  private updateDisplayValues(): void {
    const date = this.value();
    
    if (date) {
      const monthVal = (date.getMonth() + 1).toString().padStart(2, '0');
      const dayVal = date.getDate().toString().padStart(2, '0');
      const yearVal = date.getFullYear().toString();
      
      this.month.set(monthVal);
      this.day.set(dayVal);
      this.year.set(yearVal);
      
      // Update input elements
      if (this.monthRef()?.nativeElement) {this.monthRef().nativeElement.value = monthVal;}
      if (this.dayRef()?.nativeElement) {this.dayRef().nativeElement.value = dayVal;}
      if (this.yearRef()?.nativeElement) {this.yearRef().nativeElement.value = yearVal;}
    } else {
      // Clear all values
      this.month.set('');
      this.day.set('');
      this.year.set('');

      if (this.monthRef()?.nativeElement) {this.monthRef().nativeElement.value = '';}
      if (this.dayRef()?.nativeElement) {this.dayRef().nativeElement.value = '';}
      if (this.yearRef()?.nativeElement) {this.yearRef().nativeElement.value = '';}
    }
  }

  private updateDateFromSegments(): void {
    const month = this.monthRef()?.nativeElement?.value || '';
    const day = this.dayRef()?.nativeElement?.value || '';
    const year = this.yearRef()?.nativeElement?.value || '';
    
    let date: Date | null = null;
    if (month && day && year && year.length === 4) {
      const monthNum = parseInt(month, 10);
      const dayNum = parseInt(day, 10);
      const yearNum = parseInt(year, 10);
      
      if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
        date = new Date(yearNum, monthNum - 1, dayNum);
        // Validate the date is real
        if (date.getFullYear() !== yearNum || date.getMonth() !== monthNum - 1 || date.getDate() !== dayNum) {
          date = null;
        }
      }
    }
    
    this.updateDate(date);
  }
  
  private focusNextSegment(segment: 'month' | 'day' | 'year'): void {
    if (segment === 'month') {this.dayRef().nativeElement.focus();}
    else if (segment === 'day') {this.yearRef().nativeElement.focus();}
    // Year is the last field
  }

  private focusPrevSegment(segment: 'month' | 'day' | 'year'): void {
    if (segment === 'day') {this.monthRef().nativeElement.focus();}
    else if (segment === 'year') {this.dayRef().nativeElement.focus();}
    // Month is the first field
  }

  /**
   * Escape, which closes the calendar and CONSUMES the key.
   *
   * Opening the calendar does not move focus into it, so the keystroke a user
   * actually makes starts on a date segment — inside this host, not inside the
   * overlay. That is the path the `keydownEvents()` subscription in
   * `createOverlay` cannot serve: CDK's `OverlayKeyboardDispatcher` listens on
   * `<body>`, so any ancestor that stops the key first means it never runs.
   * `tn-drawer` in `over` mode is exactly such an ancestor — it calls
   * `stopPropagation()` on Escape from a handler on its own panel element — so
   * a calendar left waiting for the dispatcher stayed open while the drawer
   * closed underneath it (#324).
   *
   * Consuming it also keeps a `tn-side-panel` from acting on the same key:
   * since #322 the panel is a CDK overlay subscribed through that dispatcher,
   * and closing this calendar disposes its overlay mid-keystroke, leaving the
   * panel as the top-most subscriber for an Escape allowed to carry on.
   *
   * With the calendar closed the key is NOT consumed: there is nothing to
   * close and it belongs to whatever contains this field.
   *
   * Why the HOST rather than the segment inputs: `stopPropagation()` stops
   * ANCESTOR listeners, not other listeners on the same element. From here a
   * `tnTooltip` on this component still sees Escape and dismisses itself, and
   * only the containers ABOVE this field stop seeing it — the same placement
   * `tn-select` and `tn-autocomplete` use.
   */
  protected onHostKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.isOpen()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.close();
  }

  openDatepicker(): void {
    if (this.isOpen()) {return;}

    this.createOverlay();
    this.isOpen.set(true);
    // No calendar state to reset — the calendar renders whatever date this component
    // binds to it, so reopening already shows the current value.
  }

  close(): void {
    if (this.overlayRef) {
      this.overlayRef.dispose();
      this.overlayRef = undefined;
      this.portal = undefined;
    }
    this.isOpen.set(false);
  }

  private createOverlay(): void {
    if (this.overlayRef) {return;}

    const positions: ConnectedPosition[] = [
      {
        originX: 'start',
        originY: 'bottom',
        overlayX: 'start',
        overlayY: 'top',
        offsetY: 8,
      },
      {
        originX: 'start',
        originY: 'top',
        overlayX: 'start',
        overlayY: 'bottom',
        offsetY: -8,
      },
      {
        originX: 'end',
        originY: 'bottom',
        overlayX: 'end',
        overlayY: 'top',
        offsetY: 8,
      },
      {
        originX: 'end',
        originY: 'top',
        overlayX: 'end',
        overlayY: 'bottom',
        offsetY: -8,
      },
    ];

    // Rigid dimensions, like tn-select and tn-file-picker. With flexible
    // dimensions on, CDK sizes the bounding box to the whole space between the
    // trigger and the viewport edge and lets the pane grow into it, so the
    // calendar (a block whose month table is `width: 100%`) stretched across
    // the screen. Rigid + push keeps the pane content-sized and fully visible.
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.wrapperEl())
      .withFlexibleDimensions(false)
      .withViewportMargin(8)
      .withPush(true)
      .withPositions(positions);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      panelClass: 'tn-datepicker-overlay'
    });

    // Close datepicker when backdrop is clicked
    // No teardown to track: `dispose()` in close() ends this subscription with the
    // overlay, and ngOnDestroy closes.
    this.overlayRef.backdropClick().subscribe(() => {
      this.close();
    });

    // Escape arriving from INSIDE the calendar — a day button the user tabbed
    // or clicked to. That keydown starts in the overlay, which is not under
    // this component's host, so `onHostKeydown` never sees it; CDK's keyboard
    // dispatcher does, and hands the key to the top-most attached overlay that
    // HAS subscribers, stopping there. Subscribing is what makes this calendar
    // — rather than a `tn-side-panel` or dialog underneath it — the thing that
    // Escape closes (#324).
    //
    // Escape from the date segments is the other half and is handled on the
    // host, because an ancestor can stop the key before the dispatcher runs.
    this.overlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        this.close();
      }
    });

    this.portal = new TemplatePortal(this.calendarTemplate(), this.viewContainerRef);
    this.overlayRef.attach(this.portal);
  }
}