export interface PickerLabels {
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  chooseMonth: string;
  chooseYear: string;
  chooseDay: string;
  calendar: string;
  today: string;
  chooseDate: string;
  chooseTime: string;
  hours: string;
  minutes: string;
  half: string;
  am: string | null;
  pm: string | null;
  chooseColor: string;
  colors: string;
  noColor: string;
  hex: string;
  wrongHex: string;
  hue: string;
  saturation: string;
  brightness: string;
  clear: string;
  cancel: string;
  done: string;
}

export const PICKER_LABELS: PickerLabels = {
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Earlier years',
  nextYears: 'Later years',
  chooseMonth: 'Choose a month',
  chooseYear: 'Choose a year',
  chooseDay: 'Back to days',
  calendar: 'Calendar',
  today: 'today',
  chooseDate: 'Choose a date',
  chooseTime: 'Choose a time',
  hours: 'Hours',
  minutes: 'Minutes',
  half: 'AM or PM',
  am: null,
  pm: null,
  chooseColor: 'Choose a color',
  colors: 'Colors',
  noColor: 'No color',
  hex: 'Hex code',
  wrongHex: 'Write a color like #1E90FF',
  hue: 'Hue',
  saturation: 'Saturation',
  brightness: 'Brightness',
  clear: 'Clear',
  cancel: 'Cancel',
  done: 'Done',
};

export const wordsOf = (labels: Partial<PickerLabels> | undefined): PickerLabels => ({
  ...PICKER_LABELS,
  ...Object.fromEntries(Object.entries(labels ?? {}).filter(([, word]) => word !== undefined)),
});
