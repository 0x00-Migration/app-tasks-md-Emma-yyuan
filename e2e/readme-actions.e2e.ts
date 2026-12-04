// Runs the steps of the README table "How to test each action" in order and checks
// the expected results, so the table stays true.
import { test, expect } from 'acdev/test'

test('the README action table: every step gives the result it says', async ({ app, acde }) => {
  const call = (name: string, args: any) => acde.action('tasks-md', name, args) as Promise<any>
  await expect(app!.getByRole('button', { name: /^(新建卡片|Create card): / })).toHaveCount(3)
  const zh = (await app!.getByRole('button', { name: '导出看板' }).count()) > 0
  const [todo, doing, done] = zh ? ['待办', '进行中', '已完成'] : ['To do', 'In progress', 'Done']

  const board = (await call('list_board', {})).output.lanes
  expect(board.map((l: any) => l.name).sort()).toEqual([todo, doing, done].sort())

  expect((await call('create_lane', { name: 'Agent' })).output).toEqual({ lane: 'Agent' })
  const again: any = await call('create_lane', { name: 'Agent' }).catch((e: any) => ({ error: { code: 'thrown', message: String(e) } }))
  expect(again.error.code).toBe('exists')

  const made = await call('create_card', { lane: todo, name: 'Call the school', tags: ['agent'], due: '2026-12-31', content: 'Ask about Friday.' })
  expect(made.output).toEqual({ lane: todo, card: 'Call the school' })
  await expect(app!.getByRole('button', { name: /^(更多操作|Show options): Call the school$/ })).toHaveCount(1)

  expect((await call('move_card', { name: 'Call the school', to: 'Agent' })).output).toEqual({ card: 'Call the school', from: todo, to: 'Agent' })
  await app!.reload()
  await expect(app!.getByRole('button', { name: /^(更多操作|Show options): Call the school$/ })).toHaveCount(1)

  const after = (await call('list_board', {})).output.lanes
  expect(after.find((l: any) => l.name === 'Agent').cards).toEqual([{ name: 'Call the school', tags: ['agent'], due: '2026-12-31' }])

  const markdown = (await call('export_board', {})).output.markdown
  expect(markdown.startsWith('# Tasks.md')).toBe(true)
  expect(markdown).toContain('## Agent')
  expect(markdown).toContain('### Call the school')
  expect(markdown).toContain('Ask about Friday.')

  const bad: any = await call('create_card', { lane: 'Nope', name: 'x' }).catch((e: any) => ({ error: { code: 'thrown', message: String(e) } }))
  expect(bad.error.code).toBe('not_found')
  expect(bad.error.message).toContain(todo)
})
