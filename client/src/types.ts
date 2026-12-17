export type ColorLabel =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple';

export interface Task {
  id: number;
  sectionId: number;
  title: string;
  description: string | null;
  colorLabel: ColorLabel | null;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Section {
  id: number;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface SectionWithTasks extends Section {
  tasks: Task[];
}

export interface BoardResponse {
  sections: SectionWithTasks[];
}

export type ErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string>;
  };
}

export interface CreateTaskInput {
  sectionId: number;
  title: string;
  description?: string | null;
  colorLabel?: ColorLabel | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  colorLabel?: ColorLabel | null;
  sectionId?: number;
  isCompleted?: boolean;
}

export interface ColorLabelOption {
  value: ColorLabel;
  label: string;
  barClass: string;
  swatchClass: string;
  ringClass: string;
}

export const COLOR_LABEL_OPTIONS: readonly ColorLabelOption[] = [
  {
    value: 'red',
    label: 'Red',
    barClass: 'bg-red-500',
    swatchClass: 'bg-red-500',
    ringClass: 'ring-red-500',
  },
  {
    value: 'orange',
    label: 'Orange',
    barClass: 'bg-orange-500',
    swatchClass: 'bg-orange-500',
    ringClass: 'ring-orange-500',
  },
  {
    value: 'yellow',
    label: 'Yellow',
    barClass: 'bg-amber-400',
    swatchClass: 'bg-amber-400',
    ringClass: 'ring-amber-400',
  },
  {
    value: 'green',
    label: 'Green',
    barClass: 'bg-emerald-500',
    swatchClass: 'bg-emerald-500',
    ringClass: 'ring-emerald-500',
  },
  {
    value: 'blue',
    label: 'Blue',
    barClass: 'bg-blue-500',
    swatchClass: 'bg-blue-500',
    ringClass: 'ring-blue-500',
  },
  {
    value: 'purple',
    label: 'Purple',
    barClass: 'bg-purple-500',
    swatchClass: 'bg-purple-500',
    ringClass: 'ring-purple-500',
  },
] as const;

export const COLOR_LABEL_MAP: Record<ColorLabel, ColorLabelOption> = {
  red: COLOR_LABEL_OPTIONS[0],
  orange: COLOR_LABEL_OPTIONS[1],
  yellow: COLOR_LABEL_OPTIONS[2],
  green: COLOR_LABEL_OPTIONS[3],
  blue: COLOR_LABEL_OPTIONS[4],
  purple: COLOR_LABEL_OPTIONS[5],
};
