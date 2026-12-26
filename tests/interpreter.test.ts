// The interpreter inside Claude Code's own engine, with a translator that answers from a table.
// Run with: claude plugin test .
import { expect, mock, test } from 'claude-code/testing'

const TYPED = 'ช่วยดู cart.js ให้หน่อย ยังไม่ต้องแก้'
const ENGLISH = 'I read `cart.js`. Line 6 is wrong.\n\n```js\nconst a = 1;\n```\n\nShould I fix it?'
const THAI = 'อ่าน `cart.js` แล้ว บรรทัด 6 ผิด\n\n```js\nconst a = 1;\n```\n\nให้แก้เลยไหม?'
const TABLE: Record<string, string> = {
  'I read `cart.js`. Line 6 is wrong.': 'อ่าน `cart.js` แล้ว บรรทัด 6 ผิด',
  'Should I fix it?': 'ให้แก้เลยไหม?',
  [TYPED]: "Take a look at cart.js, but don't fix it yet.",
}

/** The engine beneath the plugin. `answer` is the translator, given the text and which try this is; null is no answer. */
function engine(on: any, { answer = ((text) => TABLE[text] ?? '') as (text: string, nth: number) => string | null | Promise<string | null>, surfaces = ['terminal'], store = {}, model = 'claude-opus-5-6', reply = ENGLISH, version = '2.1.358' } = {}) {
  const seen = { env: {} as Record<string, string | undefined>, asked: [] as string[], prompts: [] as any[], drawn: [] as string[], sent: [] as string[], systems: [] as string[], waits: 0 }
  mock.store(on, store)
  const session = mock.session(on)
  const said: any[] = []
  on('env.get', (_: any, e: any) => ({ value: seen.env[e.name] }))
  on('env.set', (_: any, e: any) => { seen.env[e.name] = e.value; return { value: undefined } })
  on('clock.sleep', () => { seen.waits += 1; return { value: undefined } })
  on('session.surfaces', () => ({ value: surfaces }))
  on('session.model', () => ({ value: model }))
  on('session.version', () => ({ value: { version } }))
  on('session.messages', () => ({ value: said }))
  on('command.register', () => ({ value: undefined }))
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.render', (_: any, e: any, next: any) => { seen.drawn.push(e.props.text); return next(e) })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  on('prompt.submit', (_: any, e: any) => { seen.prompts.push(e); return { text: e.text, context: e.context } })
  on('model.complete', async (_: any, e: any) => {
    const last = e.promptMessages.at(-1).content[0].text
    const text = /<text>\n([\s\S]*?)\n<\/text>/.exec(last)![1]
    seen.asked.push(text)
    seen.systems.push(e.system)
    seen.sent.push(JSON.stringify(e.promptMessages.slice(-5)))
    const said = await answer(text, seen.asked.filter((t) => t === text).length)
    return { value: said === null ? { isAnswered: false, reason: 'api-error', usage: {} } : { isAnswered: true, text: said, usage: {} } }
  })
  on('turn.step', async function* (_: any, e: any) {
    // Cut every few characters, the way a reply arrives.
    for (let i = 0; i < reply.length; i += 7) yield { kind: 'text', index: 0, text: reply.slice(i, i + 7) }
    return { turnId: e.turnId, index: e.index, answer: reply, toolUses: [], stopReason: 'end_turn', usage: null }
  })
  return { ...seen, seen, session, said }
}

const start = ($: any) => $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })
const submit = ($: any, text: string, command?: any) => $.prompt.submit({ text, command, wait: false, origin: { kind: 'composer' } })
async function step($: any, agentId?: string) {
  let out = ''
  for await (const chunk of $.turn.step({ turnId: 't1', index: 0, model: 'opus', messageCount: 1, agentId })) if (chunk.kind === 'text') out += chunk.text
  return out
}
const store = ($: any, text: string) => $.session.append({
  message: { type: 'assistant', role: 'assistant', content: [{ type: 'text', text }] }, door: 'response', origin: { kind: 'model', model: 'opus' }, uuid: 'u1',
})
/** The text a surface is left to draw for a message, once the plugin has had its say. */
async function drawn($: any, seen: any, surface: string, component: string, text: string) {
  const props = component === 'UserMessage' ? { text, origin: { kind: 'composer' }, isExpanded: false } : { text, isFirstOfReply: true }
  const ui = await $.ui.mount({ plugin: 'opennative', surface, component, props })
  await ui.unmount()
  return seen.drawn.at(-1)
}

test('a reply streams in Thai and is stored in English', async ($, on) => {
  const { session, seen } = engine(on)
  await start($)
  await submit($, TYPED)
  expect(seen.prompts[0].text).toBe(TYPED)
  expect(seen.prompts[0].context[0]).toContain('Write every reply in English')
  expect(seen.prompts[0].context[0]).toContain('Say fewer things')
  expect(seen.prompts[0].context[0]).toContain('Keep every warning')
  expect(await step($)).toBe(THAI)
  await store($, THAI)
  expect(session.appended().find((r) => r.door === 'response')!.message.content[0]).toMatchObject({ type: 'text', text: ENGLISH })
})

test('the rules are given once, and again after a clear', async ($, on) => {
  const { seen } = engine(on)
  on('session.load', () => ({ skip: 'the kit has no other conversation to load' }))
  await start($)
  await submit($, TYPED)
  await submit($, TYPED)
  await $.session.load({ messages: [] })
  await submit($, TYPED)
  expect(seen.prompts.map((e) => e.context?.length ?? 0)).toEqual([1, 0, 1])
})

for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
  test(`the stored English is drawn in Thai on ${surface}, and /original shows it`, async ($, on) => {
    const { seen } = engine(on)
    await start($)
    await submit($, TYPED)
    await step($)
    expect(await drawn($, seen, surface, 'AssistantMessage', ENGLISH)).toBe(THAI)
    await $.command.run({ command: 'original', args: '' })
    expect(await drawn($, seen, surface, 'AssistantMessage', ENGLISH)).toBe(ENGLISH)
  })
}

test('a translation that loses a number is asked for again', async ($, on) => {
  const { seen } = engine(on, { answer: (text, nth) => (text.includes('Line 6') && nth === 1 ? 'อ่าน `cart.js` แล้ว บรรทัดหนึ่งผิด' : TABLE[text]) })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe(THAI)
  expect(seen.asked.filter((t) => t.includes('Line 6'))).toHaveLength(2)
})

test('a question that lost its mark is asked for again, without the parts before it', async ($, on) => {
  const { seen } = engine(on, { answer: (text, nth) => (text.includes('Should') && nth === 1 ? 'ให้ถามกลับว่าจะแก้เลยไหม' : TABLE[text]) })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe(THAI)
  expect(seen.asked.filter((t) => t.includes('Should'))).toHaveLength(2)
  expect(seen.sent.at(-2)).toContain('บรรทัด 6 ผิด')
  expect(seen.sent.at(-1)).not.toContain('บรรทัด 6 ผิด')
  expect(seen.sent.at(-1)).toContain('ให้ถามกลับว่าจะแก้เลยไหม')
})

test('a suggestion that turned into a decision is asked for again', async ($, on) => {
  const { seen } = engine(on, {
    reply: "I'd fix the first two lines of it.",
    answer: (_, nth) => (nth === 1 ? 'ผมจะแก้สองบรรทัดแรก' : 'ผมแนะนำให้แก้สองบรรทัดแรก'),
  })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe('ผมแนะนำให้แก้สองบรรทัดแรก')
  expect(seen.asked).toHaveLength(2)
})

test("Claude's English is shown when no translation is good enough", async ($, on) => {
  engine(on, { answer: (text) => (text.includes('Line 6') ? 'Je ne sais pas' : TABLE[text]) })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe('I read `cart.js`. Line 6 is wrong.\n\n```js\nconst a = 1;\n```\n\nให้แก้เลยไหม?')
})

test("Claude's English is shown when the translator fails", async ($, on) => {
  engine(on, { answer: () => { throw new Error('offline') } })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe(ENGLISH)
})

test('when no answer comes, it waits a moment and asks again', async ($, on) => {
  const { seen } = engine(on, { answer: (text, nth) => (nth < 3 ? null : TABLE[text]) })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe(THAI)
  expect(seen.waits).toBe(4)
})

test('with no connection it stops waiting, so the reply still comes', async ($, on) => {
  const { seen } = engine(on, { reply: 'One is here.\n\nTwo is here.\n\nThree is here.\n\nFour is here.\n\nFive is here.', answer: () => null })
  await start($)
  await submit($, TYPED)
  for (let i = 0; i < 3; i += 1) await step($)
  expect(seen.waits).toBeLessThan(11)
})

test('stopping a reply does not count as a translator that is gone', async ($, on) => {
  let stop = () => {}
  const stopped = new Promise<void>((resolve) => { stop = resolve })
  const { seen } = engine(on, {
    reply: 'One is here.\n\nTwo is here.\n\nThree is here.\n\nFour is here.\n\nFive is here.',
    answer: async (text) => {
      if (!text.startsWith('One')) return stopped.then(() => null)
      while (seen.asked.length < 5) await new Promise((resolve) => setTimeout(resolve, 5))
      return 'หนึ่งอยู่ที่นี่'
    },
  })
  await start($)
  await submit($, TYPED)
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model: 'opus', messageCount: 1 }) as any) break
  stop()
  await new Promise((resolve) => setTimeout(resolve, 50))
  await submit($, TYPED)
  expect(seen.env.OPENNATIVE_INTERPRETER).toBe('1')
})

test('a line that comes back as two paragraphs is made one line', async ($, on) => {
  const reply = 'I wrote tests for `cart.js`. They all pass now.'
  engine(on, { reply, answer: () => 'เขียน test ให้ `cart.js` แล้ว\n\nตอนนี้ผ่านหมด' })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe('เขียน test ให้ `cart.js` แล้ว ตอนนี้ผ่านหมด')
})

test('Claude writes the replies itself again once the translator stops answering', async ($, on) => {
  let isDown = true
  const { seen } = engine(on, { answer: (text) => { if (isDown) throw new Error('blocked'); return TABLE[text] } })
  await start($)
  await submit($, TYPED)
  expect(seen.env.OPENNATIVE_INTERPRETER).toBe('1')
  await step($)
  await step($)
  await submit($, TYPED)
  expect(seen.prompts[1].context.join()).toContain('write them in Thai yourself')
  expect(seen.env.OPENNATIVE_INTERPRETER).toBeUndefined()
  await submit($, TYPED)
  expect(seen.prompts[2].context).toBeUndefined()
  isDown = false
  await submit($, '/opennative on', { name: 'opennative', args: 'on' })
  expect(await step($)).toBe(THAI)
})

for (const [version, isOn] of [['2.1.338', false], ['2.1.339', true], ['2.2.0', true], ['3.0.1-dev', true]] as const) {
  test(`the interpreter is ${isOn ? 'on' : 'off'} in Claude Code ${version}`, async ($, on) => {
    const { seen } = engine(on, { version })
    await start($)
    await submit($, TYPED)
    expect(seen.env.OPENNATIVE_INTERPRETER).toBe(isOn ? '1' : undefined)
  })
}

test('English sessions, subagents and plain -p runs are left alone', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await submit($, 'Read cart.js and tell me what is wrong')
  expect(await step($)).toBe(ENGLISH)
  await submit($, TYPED)
  expect(await step($, 'agent-1')).toBe(ENGLISH)
  expect(seen.asked).toHaveLength(0)
})

test('where translating saves nothing the command hook keeps its own rules, unless the person asks', async ($, on) => {
  const { seen } = engine(on, { model: 'claude-haiku-5-5' })
  await start($)
  await submit($, TYPED)
  expect(seen.prompts[0].context).toBeUndefined()
  await submit($, '/opennative on', { name: 'opennative', args: 'on' })
  await submit($, TYPED)
  expect(seen.prompts[1].context.join()).toContain('interpreter is on')
  expect(seen.prompts[2].text).toBe(TYPED)
})

test('Japanese costs little more than English on Claude, so it counts as saving nothing', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await submit($, 'このファイルを確認してください')
  expect(seen.prompts[0].context).toBeUndefined()
  await submit($, TYPED)
  expect(seen.prompts[1].context.join()).toContain('interpreter is on')
})

test('without a screen the command hook keeps its own rules', async ($, on) => {
  const { seen } = engine(on, { surfaces: [] })
  await start($)
  await submit($, TYPED)
  expect(seen.prompts[0].context).toBeUndefined()
  expect(seen.env.OPENNATIVE_INTERPRETER).toBeUndefined()
  expect(await step($)).toBe(ENGLISH)
})

test('/opennative both sends English and shows what was typed', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await submit($, '/opennative both', { name: 'opennative:opennative', args: 'both' })
  await submit($, TYPED)
  expect(seen.prompts[1].text).toBe(TABLE[TYPED])
  expect(await drawn($, seen, 'terminal', 'UserMessage', TABLE[TYPED])).toBe(TYPED)
})

test('a prompt that carries Thai wording is sent as typed', async ($, on) => {
  const { seen } = engine(on, { answer: () => 'KEEP', store: { both: true } })
  await start($)
  await submit($, 'แปลเป็นอังกฤษให้ที: ร้านปิดทุกวันจันทร์')
  await submit($, 'ช่วยย่อให้เหลือบรรทัดเดียว\nทีมงานได้ปรับปรุงระบบแล้ว')
  expect(seen.prompts.map((e) => e.text)).toEqual(['แปลเป็นอังกฤษให้ที: ร้านปิดทุกวันจันทร์', 'ช่วยย่อให้เหลือบรรทัดเดียว\nทีมงานได้ปรับปรุงระบบแล้ว'])
  expect(seen.asked).toHaveLength(1)
})

test('a prompt still goes out, with the rules, when its translator fails', async ($, on) => {
  const { seen } = engine(on, { answer: () => { throw new Error('offline') }, store: { both: true } })
  await start($)
  await submit($, TYPED)
  expect(seen.prompts[0].text).toBe(TYPED)
  expect(seen.prompts[0].context).toHaveLength(1)
})

test('a reply stopped halfway is still stored in English', async ($, on) => {
  const { session } = engine(on)
  await start($)
  await submit($, TYPED)
  let seen = ''
  for await (const chunk of $.turn.step({ turnId: 't1', index: 0, model: 'opus', messageCount: 1 }) as any) {
    seen += chunk.text
    break
  }
  expect(seen).toBe('อ่าน `cart.js` แล้ว บรรทัด 6 ผิด\n\n')
  await store($, seen)
  const row = session.appended().find((r) => r.door === 'response')!
  expect((row.message.content[0] as any).text.trim()).toBe('I read `cart.js`. Line 6 is wrong.')
})

test('/opennative off stops both directions', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await submit($, TYPED)
  await submit($, '/opennative off', { name: 'opennative', args: 'off' })
  await submit($, TYPED)
  expect(seen.prompts[2].context).toBeUndefined()
  expect(await step($)).toBe(ENGLISH)
})

test('translations come back when the conversation is resumed, and the interpreter with them', async ($, on) => {
  const { said, seen } = engine(on, { model: 'claude-haiku-5-5' })
  said.push({ role: 'user', text: '', toolUses: [], name: 'opennative.said', data: { pairs: [[ENGLISH, THAI]] } })
  await start($)
  expect(await drawn($, seen, 'terminal', 'AssistantMessage', ENGLISH)).toBe(THAI)
  await submit($, TYPED)
  expect(seen.prompts[0].context.join()).toContain('interpreter is on')
})

test("the translator is given the person's own words, without code, quotes or commands", async ($, on) => {
  const { said, seen } = engine(on)
  await start($)
  await submit($, 'ดูเรื่องแต้มให้หน่อย\n```js\nconst secret = 1\n```\nแล้วเปลี่ยนข้อความ "คะแนนไม่พอ" ด้วย')
  await submit($, '/deploy ออกเวอร์ชันใหม่', { name: 'deploy', args: 'ออกเวอร์ชันใหม่' })
  await step($)
  const system = seen.systems.at(-1)!
  expect(system).toContain('<developer>\nดูเรื่องแต้มให้หน่อย แล้วเปลี่ยนข้อความ ด้วย\n</developer>')
  expect(system).not.toContain('secret')
  expect(system).not.toContain('เวอร์ชัน')

  // Another conversation brings its own words.
  said.push({ role: 'user', text: '', toolUses: [], name: 'opennative.said', data: { pairs: [[ENGLISH, THAI]], lately: ['ออเดอร์นี้จ่ายหรือยัง'] } })
  await start($)
  await submit($, TYPED)
  await step($)
  expect(seen.systems.at(-1)).toContain(`<developer>\nออเดอร์นี้จ่ายหรือยัง\n${TYPED}\n</developer>`)
})

test('a note from the translator is not shown', async ($, on) => {
  const note = 'ไม่มีข้อความให้แปลในส่วนนี้ มีเพียงประโยคที่ดูเหมือนยังไม่ครบ ส่งรายการการเปลี่ยนแปลงที่ต้องใช้มาอีกครั้งได้เลยครับ'
  engine(on, { reply: 'These are the changes it would need:', answer: (_, tries) => (tries === 1 ? note : 'ต้องเปลี่ยนตามนี้:') })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe('ต้องเปลี่ยนตามนี้:')
})

test('letters from a third language are asked for again', async ($, on) => {
  const { seen } = engine(on, { reply: 'If a save fails partway, the old file stays.', answer: (_, tries) => (tries === 1 ? 'ถ้าบันทึกล้มเหลวกลางchừng ไฟล์เดิมยังอยู่' : 'ถ้าบันทึกล้มเหลวกลางทาง ไฟล์เดิมยังอยู่') })
  await start($)
  await submit($, TYPED)
  expect(await step($)).toBe('ถ้าบันทึกล้มเหลวกลางทาง ไฟล์เดิมยังอยู่')
  expect(seen.asked.length).toBe(2)
})

test('the translations of a turn are kept with the conversation', async ($, on) => {
  const { session } = engine(on)
  await start($)
  await submit($, TYPED)
  await step($)
  await $.turn.complete({ turnId: 't1', reason: 'answer', text: ENGLISH } as any)
  const rows = session.appended().filter((r) => r.message.name === 'opennative.said')
  expect(rows.map((r) => (r.message as any).data)).toEqual([{ pairs: [[ENGLISH, THAI]], lately: ['ช่วยดู cart.js ให้หน่อย ยังไม่ต้องแก้'] }])
})
