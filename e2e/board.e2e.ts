// End-to-end tests in the real Dopame runtime (acdev test). Each test starts with
// an empty app data folder, so every test also covers the first start. The
// interface follows the system language, so names are matched in both languages.
import { test, expect } from 'acdev/test'

const CREATE = /^(新建卡片|Create card): /

async function isChinese(app: any) {
  await expect(app.getByRole('button', { name: CREATE })).toHaveCount(3)
  return (await app.getByRole('button', { name: '导出看板' }).count()) > 0
}

test('a new board opens with three lanes and sample cards in the interface language', async ({ app }) => {
  const zh = await isChinese(app)
  await expect(app!.getByRole('button', { name: zh ? '新建卡片: 待办' : 'Create card: To do' })).toHaveCount(1)
  await expect(app!.getByText(zh ? '欢迎使用 Tasks.md' : 'Welcome to Tasks.md')).toHaveCount(1)
  await expect(app!.getByText(zh ? /今天到期/ : /Due today/)).toHaveCount(1)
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
