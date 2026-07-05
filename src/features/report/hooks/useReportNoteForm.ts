import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const reportNoteSchema = z.object({
  note: z.string().max(500).optional(),
});

export type ReportNoteFormValues = z.infer<typeof reportNoteSchema>;

/** Future-ready form hook for optional citizen notes on reports. */
export function useReportNoteForm(defaultValues?: Partial<ReportNoteFormValues>) {
  return useForm<ReportNoteFormValues>({
    resolver: zodResolver(reportNoteSchema),
    defaultValues: {
      note: '',
      ...defaultValues,
    },
    mode: 'onChange',
  });
}
