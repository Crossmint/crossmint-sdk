import { z } from "zod";

export const protectedInputOutgoingEvents = {
    "protected-input:collect": z.object({
        requestId: z.string().min(1),
        jwt: z.string().min(1),
        apiKey: z.string().min(1),
        // zod 3's `datetime({ offset: true })` format; zod 4 rejects `+0530` and `+05` offsets.
        expiresAt: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(([+-]\d{2}(:?\d{2})?)|Z)$/)
            .optional(),
    }),
    "protected-input:reset": z.object({}),
    "protected-input:state": z.object({ disabled: z.boolean(), invalid: z.boolean() }),
};
export type ProtectedInputOutgoingEventMap = typeof protectedInputOutgoingEvents;
