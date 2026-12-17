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
    barClass: 'bg-[#DC5347]',
    swatchClass: 'bg-[#DC5347]',
    ringClass: 'ring-[#DC5347]',
  },
  {
    value: 'orange',
    label: 'Orange',
    barClass: 'bg-[#D97736]',
    swatchClass: 'bg-[#D97736]',
    ringClass: 'ring-[#D97736]',
  },
  {
    value: 'yellow',
    label: 'Yellow',
    barClass: 'bg-[#C89B2B]',
    swatchClass: 'bg-[#C89B2B]',
    ringClass: 'ring-[#C89B2B]',
  },
  {
    value: 'green',
    label: 'Green',
    barClass: 'bg-[#3D8B62]',
    swatchClass: 'bg-[#3D8B62]',
    ringClass: 'ring-[#3D8B62]',
  },
  {
    value: 'blue',
    label: 'Blue',
    barClass: 'bg-[#3E74B8]',
    swatchClass: 'bg-[#3E74B8]',
    ringClass: 'ring-[#3E74B8]',
  },
  {
    value: 'purple',
    label: 'Purple',
    barClass: 'bg-[#845EC2]',
    swatchClass: 'bg-[#845EC2]',
    ringClass: 'ring-[#845EC2]',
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
