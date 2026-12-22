import { z } from 'zod';

// Faixas de atendimento da semana, no horário de Brasília.

// De meia em meia hora, no formato 09:30: a ordem alfabética é a das horas.
const ClockSchema = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/);

export const TimeRangeSchema = z.object({ start: ClockSchema, end: ClockSchema });

/* As mensagens são as que o mentor lê, com o índice da faixa no caminho do erro. */
export const DayRangesSchema = z
  .array(TimeRangeSchema)
  .max(12)
  .superRefine((ranges, context) => {
    ranges.forEach(({ start, end }, i) => {
      const clash = ranges.some(
        (other, j) => j !== i && other.start < other.end && start < other.end && other.start < end
      );
      const message =
        end <= start
          ? 'O fim precisa ser depois do início.'
          : clash
            ? 'Esta faixa se sobrepõe a outra do mesmo dia.'
            : null;
      if (message) context.addIssue({ code: 'custom', path: [i], message });
    });
  });

export const DayPlanSchema = z.object({ ranges: DayRangesSchema });

// 0 é domingo.
export const WeekdaySchema = z.coerce.number().int().min(0).max(6);

/* Uma lista de faixas por dia; a posição é o dia da semana. */
export const WeekSchema = z.array(DayRangesSchema).length(7);

export type TimeRange = z.infer<typeof TimeRangeSchema>;
export type DayPlan = z.infer<typeof DayPlanSchema>;
export type Week = z.infer<typeof WeekSchema>;
