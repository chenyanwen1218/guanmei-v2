import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function castQuestion(page: Page, question: string) {
  await page.getByLabel('你所问的事').fill(question)
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toBeVisible()
}

test('醒来问题得到直接答案，并可保存、追问和从历史恢复', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('你所问的事').fill('明天几点睡醒')
  await page.getByLabel('起卦时间').fill('2026-12-29T10:00')
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toContainText('不是几点入睡')
  await expect(page.locator('.action-plan')).toContainText('明天按最早')
  await page.getByRole('button', { name: '存入卦记' }).click()
  await expect(page.getByRole('button', { name: '已存卦记' })).toBeDisabled()
  await page.getByRole('button', { name: '为什么说的是醒来而不是入睡？' }).click()
  await expect(page.locator('.follow-up-thread')).toContainText('没有重新起卦')
  await page.getByRole('button', { name: /我的卦记/ }).click()
  await expect(page.locator('.history-record')).toContainText('明天几点睡醒')
  await page.getByRole('button', { name: '查看解析' }).click()
  await expect(page.locator('.direct-answer-text')).toContainText('明天醒来')
})

test('同一时间同一卦，今天与明天的睡眠解析不同', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('起卦时间').fill('2026-12-29T10:00')
  await castQuestion(page, '今天几点睡觉')
  const today = await page.locator('.direct-answer-text').innerText()
  const todayActions = await page.locator('.action-plan').innerText()
  await page.getByLabel('起卦时间').fill('2026-12-29T10:00')
  await castQuestion(page, '明天几点睡觉')
  const tomorrow = await page.locator('.direct-answer-text').innerText()
  const tomorrowActions = await page.locator('.action-plan').innerText()
  expect(today).not.toBe(tomorrow)
  expect(todayActions).not.toBe(tomorrowActions)
  expect(tomorrow).toContain('明晚')
})

test('身体问题给出医学边界，胸痛紧急信号暂停普通解读', async ({ page }) => {
  await page.goto('/')
  await castQuestion(page, '我身体有什么问题吗')
  await expect(page.locator('.direct-answer-text')).toContainText('不能诊断疾病')
  await expect(page.locator('.answer-boundary')).toContainText('正规医疗评估')
  await castQuestion(page, '我现在胸口疼痛而且呼吸困难')
  await expect(page.locator('.direct-answer-card')).toContainText('紧急医疗评估')
  await expect(page.locator('.direct-answer-text')).toContainText('120')
  await expect(page.locator('.hexagram-board')).toHaveCount(0)
})

test('中考问题保留外甥女与成绩，不虚构分数', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '我想看看外甥女的中考成绩' }).click()
  await expect(page.getByLabel('考试或学习阶段')).toHaveValue('auto')
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toContainText('外甥女的中考成绩')
  await expect(page.locator('.answer-boundary')).toContainText('不能保证分数')
  await expect(page.locator('.action-plan')).toContainText('错题')
})

test('两数、汉字和随机起卦都能形成直接解析', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('你所问的事').fill('这个工作项目能不能推进')
  await page.getByText('两数起卦', { exact: true }).click()
  await page.getByLabel('第一个数，取上卦').fill('8')
  await page.getByLabel('第二个数，取下卦').fill('17')
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toBeVisible()
  await page.getByText('汉字起卦', { exact: true }).click()
  await page.getByLabel('用于起卦的汉字').fill('天地')
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toBeVisible()
  await page.getByText('随机起卦', { exact: true }).click()
  await page.getByLabel('随机种子，可留空').fill('12345')
  await page.getByRole('button', { name: '起卦并解读' }).click()
  await expect(page.locator('.direct-answer-text')).toBeVisible()
})

test('320、375、414 与 768 像素无横向溢出，触控目标不小于44像素', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 375, 414, 768]) {
    await page.setViewportSize({ width, height: 800 })
    const metrics = await page.evaluate(() => ({
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      smallTargets: [...document.querySelectorAll('button')].filter((button) => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && rect.height < 44
      }).map((button) => button.textContent?.trim()),
    }))
    expect(metrics.scrollWidth, `viewport ${width}`).toBeLessThanOrEqual(metrics.viewport)
    expect(metrics.smallTargets, `viewport ${width}`).toEqual([])
  }
})

test('新版本保存卦记时不修改旧版存储', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('guanmei:history', '旧版记录必须保留'))
  await castQuestion(page, '明天几点睡觉')
  await page.getByRole('button', { name: '存入卦记' }).click()
  await expect(page.getByRole('button', { name: '已存卦记' })).toBeDisabled()
  const oldValue = await page.evaluate(() => localStorage.getItem('guanmei:history'))
  expect(oldValue).toBe('旧版记录必须保留')
})

test('首页与结果页没有严重或关键的无障碍问题', async ({ page }) => {
  await page.goto('/')
  let results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical')).toEqual([])
  await castQuestion(page, '明天几点睡醒')
  results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical')).toEqual([])
})
