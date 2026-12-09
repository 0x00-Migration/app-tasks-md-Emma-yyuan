// End-to-end tests in the real Dopame runtime (acdev test). Each test starts with
// an empty app data folder, so every test also covers the first start. The
// interface follows the system language, so names are matched in both languages.
import { test, expect } from 'acdev/test'

const CREATE = /^(新建卡片|Create card): /

// An agent action makes the page reload about 300 ms later to show what changed.
// Wait for that reload before touching the page, or the click can hit the old page
// and fail with "the page went away".
const afterAction = () => new Promise((resolve) => setTimeout(resolve, 1500))

async function isChinese(app: any) {
  await expect(app.getByRole('button', { name: CREATE })).toHaveCount(3)
  return (await app.getByRole('button', { name: '导出看板' }).count()) > 0
}

test('a new board opens with three lanes and sample cards in the interface language', async ({ app }) => {
  const zh = await isChinese(app)
  await expect(app!.getByRole('button', { name: zh ? '新建卡片: 待办' : 'Create card: To do' })).toHaveCount(1)
  await expect(app!.getByText(zh ? '欢迎使用 Tasks.md' : 'Welcome to Tasks.md')).toHaveCount(1)
  await expect(app!.getByText(zh ? /今天到期/ : /Due today/)).toHaveCount(1)
  // The card dialog: the due date input and the editor area have names (system agent can operate).
  await app!.getByRole('button', { name: zh ? /打开看板 示例/ : /Open the board Sample/ }).click()
  await expect(app!.getByLabel(zh ? '到期日' : 'Due date')).toHaveCount(1)
  const editorAreas = app!.getByLabel(zh ? '卡片内容（Markdown）' : 'Card content (Markdown)')
  expect(await editorAreas.count()).toBeGreaterThan(0)
})

test('a new card is saved and still there after a reload', async ({ app }) => {
  const zh = await isChinese(app)
  await app!.getByRole('button', { name: zh ? '新建卡片: 进行中' : 'Create card: In progress' }).click()
  const name = app!.getByRole('textbox', { name: /^(卡片|Card)$/ }).first()
  await name.press('ctrl+a backspace')
  await name.fill('Buy milk')
  await name.press('Enter')
  await expect(app!.getByRole('button', { name: /Show options: Buy milk|更多操作: Buy milk/ })).toHaveCount(1)
  await app!.reload()
  await expect(app!.getByRole('button', { name: /Show options: Buy milk|更多操作: Buy milk/ })).toHaveCount(1)
  await expect(app!.getByRole('button', { name: CREATE })).toHaveCount(3)
})

test('a card dragged to another lane stays there after a reload', async ({ app }) => {
  const zh = await isChinese(app)
  const card = app!.getByRole('button', { name: zh ? /打开看板 示例/ : /Open the board Sample/ })
  const target = app!.getByRole('button', { name: zh ? /今天要做的事 示例/ : /Today's task Sample/ })
  // The board saves its lane order once right after it loads; drag after that.
  await new Promise((resolve) => setTimeout(resolve, 800))
  await card.dragTo(target)
  await expect(app!.getByRole('heading', { name: zh ? '2 卡片' : '2 Cards' })).toHaveCount(2)
  await app!.reload()
  const lane = app!.getByRole('heading', { name: zh ? '1 卡片' : '1 Card' })
  // Done is left with no card, In progress has two.
  await expect(app!.getByRole('heading', { name: zh ? '2 卡片' : '2 Cards' })).toHaveCount(2)
  await expect(lane).toHaveCount(0)
})

test('the tag filter shows only the cards with that tag', async ({ app }) => {
  const zh = await isChinese(app)
  await app!.getByRole('combobox', { name: zh ? '按标签筛选' : 'Filter by tag' }).selectOption(zh ? '说明' : 'Guide')
  await expect(app!.getByRole('button', { name: / (示例|Sample)( |$)/ })).toHaveCount(0)
  await expect(app!.getByRole('button', { name: / (说明|Guide)$/ })).toHaveCount(1)
})

test('the interface switches between Chinese and English', async ({ app }) => {
  await isChinese(app)
  const language = app!.getByRole('combobox', { name: /^(语言|Language)$/ })
  await language.selectOption('en')
  await expect(app!.getByRole('button', { name: 'Export board' })).toHaveCount(1)
  await language.selectOption('zh')
  await expect(app!.getByRole('button', { name: '导出看板' })).toHaveCount(1)
})

test('export board shows the whole board as Markdown', async ({ app }) => {
  const zh = await isChinese(app)
  await app!.getByRole('button', { name: zh ? '导出看板' : 'Export board' }).click()
  await expect(app!.getByRole('button', { name: zh ? '下载 .md' : 'Download .md' })).toHaveCount(1)
  await expect(app!.getByRole('textbox', { name: zh ? '看板内容（Markdown）' : 'Board as Markdown' })).toHaveValue(/# Tasks\.md/)
})

test('a deleted card comes back with Undo, with its content, and stays after a reload', async ({ app, acde }) => {
  const zh = await isChinese(app)
  const todo = zh ? '待办' : 'To do'
  await acde.action('tasks-md', 'create_card', { lane: todo, name: 'Pay the rent', tags: ['home'], content: 'Before Friday.' })
    await afterAction()
  const options = app!.getByRole('button', { name: /^(更多操作|Show options): Pay the rent$/ })
  await expect(options).toHaveCount(1)
  await options.click()
  await app!.getByRole('button', { name: zh ? '删除' : 'Delete', exact: true }).click()
  await app!.getByRole('button', { name: zh ? '确定' : 'Confirm', exact: true }).click()
  await expect(options).toHaveCount(0)
  await expect(app!.getByText(zh ? '已删除「Pay the rent」' : 'Deleted "Pay the rent"')).toHaveCount(1)
  await app!.getByRole('button', { name: zh ? '撤销删除' : 'Undo delete' }).click()
  await expect(options).toHaveCount(1)
  await app!.reload()
  await expect(options).toHaveCount(1)
  const listed: any = await acde.action('tasks-md', 'list_board', {})
  const lane = listed.output.lanes.find((l: any) => l.name === todo)
  expect(lane.cards.find((c: any) => c.name === 'Pay the rent').tags).toEqual(['home'])
})

test('a card is moved to another lane from its menu, without dragging, and stays there after a reload', async ({ app, acde }) => {
  const zh = await isChinese(app)
  const todo = zh ? '待办' : 'To do'
  const done = zh ? '已完成' : 'Done'
  await acde.action('tasks-md', 'create_card', { lane: todo, name: 'Send the invoice', content: 'Before Monday.' })
    await afterAction()
  const options = app!.getByRole('button', { name: /^(更多操作|Show options): Send the invoice$/ })
  await expect(options).toHaveCount(1)
  await options.click()
  // The menu offers every lane except the card's own.
  await expect(app!.getByRole('button', { name: zh ? '移到「待办」' : 'Move to To do', exact: true })).toHaveCount(0)
  await app!.getByRole('button', { name: zh ? '移到「已完成」' : 'Move to Done', exact: true }).click()
  const where = async () => {
    const listed: any = await acde.action('tasks-md', 'list_board', {})
    return listed.output.lanes.filter((l: any) => l.cards.some((c: any) => c.name === 'Send the invoice')).map((l: any) => l.name)
  }
  const settled = async () => {
    for (let i = 0; i < 40; i++) {
      const lanes = await where()
      if (lanes.length === 1 && lanes[0] === done) return lanes
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    return where()
  }
  expect(await settled()).toEqual([done])
  await app!.reload()
  await expect(options).toHaveCount(1)
  expect(await where()).toEqual([done])
})

test('the look switches between the new one and the original, and is kept', async ({ app }) => {
  await isChinese(app)
  const look = app!.getByRole('combobox', { name: /^(外观|Look)$/ })
  await expect(look).toHaveValue(/^(新版|New)$/)
  await look.selectOption('classic')
  await app!.reload()
  await expect(app!.getByRole('combobox', { name: /^(外观|Look)$/ })).toHaveValue(/^(原版|Classic)$/)
  await expect(app!.getByRole('button', { name: CREATE })).toHaveCount(3)
  await app!.getByRole('combobox', { name: /^(外观|Look)$/ }).selectOption('new')
  await app!.reload()
  await expect(app!.getByRole('combobox', { name: /^(外观|Look)$/ })).toHaveValue(/^(新版|New)$/)
})

// The actions the system agent calls (acdev action / acde.action), on a new board.
test('the agent lists the board, creates a card in a new lane and moves it', async ({ app, acde }) => {
  const zh = await isChinese(app)
  const todo = zh ? '待办' : 'To do'
  const listed: any = await acde.action('tasks-md', 'list_board', {})
  expect(listed.output.lanes.map((l: any) => l.name)).toContain(todo)

  expect((await acde.action('tasks-md', 'create_lane', { name: 'Agent' }) as any).ok).toBe(true)
  await afterAction()
  await expect(app!.getByRole('button', { name: CREATE })).toHaveCount(4)

  const made: any = await acde.action('tasks-md', 'create_card', {
    lane: todo, name: 'Call the school', tags: ['agent'], due: '2026-12-31', content: 'Ask about Friday.',
  })
  expect(made.ok).toBe(true)
  await afterAction()
  await expect(app!.getByRole('button', { name: /^(更多操作|Show options): Call the school$/ })).toHaveCount(1)

  expect((await acde.action('tasks-md', 'move_card', { name: 'Call the school', to: 'Agent' }) as any).ok).toBe(true)
  const after: any = await acde.action('tasks-md', 'list_board', {})
  const agent = after.output.lanes.find((l: any) => l.name === 'Agent')
  expect(agent.cards).toEqual([{ name: 'Call the school', tags: ['agent'], due: '2026-12-31' }])

  const exported: any = await acde.action('tasks-md', 'export_board', {})
  expect(exported.output.markdown).toContain('### Call the school')
})

test('the agent gets a clear error for a lane that does not exist', async ({ app, acde }) => {
  await isChinese(app)
  const answer: any = await acde.action('tasks-md', 'create_card', { lane: 'Nope', name: 'x' }).catch((e: any) => ({ error: { message: String(e?.message ?? e) } }))
  expect(answer.error.code).toBe('not_found')
  expect(answer.error.message).toContain('no lane "Nope"')
})
