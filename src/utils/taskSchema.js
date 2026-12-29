import { z } from 'zod'
import { PRIORITIES, REPEATS, parseTags } from './task'

// Checks for new task input. Loading saved tasks stays tolerant (see normalizeTask),
// so task.js must not import this file.

const TAGS_MESSAGE = 'Tags must be a list of text values.'
const SUBTASK_MESSAGE = 'Subtasks must each have a title.'

// Messages are passed as the error parameter so wrong types get the same message.
const title = z.string('Title is required.').trim().min(1, 'Title is required.')
const subtaskTitle = (message) => z.string(message).trim().min(1, message)
const notes = z.string('Notes must be text.').trim()
const dueDate = (message) =>
  z.string(message).refine((v) => v === '' || z.iso.date().safeParse(v).success, message)
const priority = z.enum(PRIORITIES, 'Priority must be low, medium or high.')
const repeat = z.enum(['none', ...REPEATS], 'Repeat must be none, daily, weekly or monthly.')
const completed = z.boolean('Completed must be true or false.')

export const taskFormSchema = z.object({
  todo: title,
  notes,
  dueDate: dueDate('Enter a real due date with a 4-digit year.').transform((v) => v || null),
  priority,
  repeat,
  tags: z.string('Tags must be text.').transform(parseTags),
})

export const subtaskSchema = z.object({ title: subtaskTitle('Subtask title is required.') })

// Only the title is required. normalizeTask supplies defaults for missing or null values.
export const importedTaskSchema = z.object({
  todo: title,
  notes: notes.nullish(),
  dueDate: dueDate('Due date must be a real date written as YYYY-MM-DD.').nullish(),
  priority: priority.nullish(),
  repeat: repeat.nullish(),
  tags: z.array(z.string(TAGS_MESSAGE), TAGS_MESSAGE).nullish(),
  subtasks: z
    .array(
      z.object(
        {
          title: subtaskTitle(SUBTASK_MESSAGE),
          done: z.boolean('Subtask done must be true or false.').nullish(),
        },
        SUBTASK_MESSAGE
      ),
      'Subtasks must be a list.'
    )
    .nullish(),
  Completed: completed.nullish(),
  completed: completed.nullish(), // older field name
})

// The first message for each top-level field.
export function fieldErrors(error) {
  const errors = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0])
    if (!(field in errors)) errors[field] = issue.message
  }
  return errors
}
