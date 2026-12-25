<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
    <img src="assets/hero-light.svg" width="900" alt="กฎข้อเดียวกันบน Claude ใช้ 18 token ในภาษาอังกฤษ และ 49 token ในภาษาไทย">
  </picture>
</p>

<h1 align="center">OpenNative</h1>

<p align="center">
  <b>สั่งงาน AI เป็นภาษาไทยเหมือนเดิม แต่ไม่ต้องจ่าย token เพิ่มในส่วนที่คุณไม่ได้อ่าน</b><br>
  Agent skill สำหรับ Claude Code, Codex, Cursor และตัวอื่นๆ
</p>

<p align="center">
  <a href="https://github.com/Kanompung1988/OpenNative/actions/workflows/test.yml"><img src="https://github.com/Kanompung1988/OpenNative/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-257de0" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/dependencies-0-257de0" alt="No dependencies">
</p>

<p align="center"><a href="README.md">English</a> · <b>ภาษาไทย</b></p>

## ติดตั้ง

**Claude Code**

```
/plugin marketplace add Kanompung1988/OpenNative
/plugin install opennative@opennative
```

เสร็จแล้ว พิมพ์ภาษาไทยได้เลย มันจะเปิดตัวเอง ส่วน session ที่คุยเป็นภาษาอังกฤษจะไม่โหลดอะไรเพิ่ม

**Codex, Cursor และ agent ตัวอื่น**

```bash
npx skills add Kanompung1988/OpenNative
```

กลุ่มนี้ไม่มีการเปิดอัตโนมัติ agent จะหยิบ skill มาใช้เองเมื่อเข้ากับงาน หรือจะเรียกชื่อ skill ก็ได้

## ได้ผลจริงไหม

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/result-dark.svg">
    <img src="assets/result-light.svg" width="900" alt="บน Claude Opus ค่าใช้จ่ายลด 26% output token ลด 23% เวลาลด 18% ผ่านการตรวจ 40 จาก 40 ข้อ">
  </picture>
</p>

เรารัน session เขียนโค้ดภาษาไทยชุดเดียวกันใน Claude Code แบบมีและไม่มี OpenNative ทั้งหมด 7 คำสั่ง
มีทั้งถามตอบ แก้บั๊กสองจุด เพิ่ม validation เพิ่มฟีเจอร์ และสรุปงาน แล้วใช้ script ตรวจว่าโค้ดที่ได้ถูกต้อง

| เฉลี่ยต่อ session ฝั่งละ 5 รอบ | Opus 5.6 ไม่ใช้ | Opus 5.6 ใช้ | เปลี่ยนไป | Haiku 5.5 เปลี่ยนไป |
|---|--:|--:|--:|--:|
| ค่าใช้จ่าย | $0.72 | $0.54 | **−26%** | −5% |
| Output token | 13,020 | 10,080 | **−23%** | −11% |
| ตัวอักษรไทยในคำตอบ | 5,551 | 3,887 | **−30%** | −21% |
| เวลา | 118 วินาที | 98 วินาที | **−18%** | −9% |
| ผ่านการตรวจ | 40/40 | 40/40 | เท่ากัน | เท่ากัน |

สิ่งที่ตัวเลขพวกนี้ไม่ได้บอก:

- **คุ้มเมื่อคุยกันยาว** ถ้าสั่งสั้นๆ ครั้งเดียวจบ กฎของ skill เอง (423 token) อาจแพงกว่าที่ประหยัดได้
- **ส่วนใหญ่ประหยัดได้เพราะคำตอบสั้นลง** โดยยังเก็บคำเตือนและคำถามค้างไว้ครบ เราไม่ได้เทียบกับการสั่งว่า
  "ตอบสั้นๆ" เฉยๆ
- ทดสอบกับโปรเจกต์เล็กๆ หนึ่งตัว ภาษาไทย และสองโมเดล ผลของคุณอาจต่างไป [ลองวัดเองได้](#วัดเองได้)

## ทำอะไรให้บ้าง

### 1. ทำงานเป็นอังกฤษ ตอบเป็นไทย

แผนงาน โน้ต และคำสั่งที่ส่งให้ subagent จะเขียนเป็นภาษาอังกฤษ ส่วนคำตอบถึงคุณยังเป็นภาษาไทยและขึ้นต้นด้วยผลลัพธ์
ชื่อตัวแปร path ข้อความ error และข้อความบนหน้าจอจะอยู่ตามที่คุณเขียนทุกตัวอักษร ปุ่มที่ต้องเขียนว่า
`"ยืนยันรับเงิน"` ก็ยังเขียนแบบนั้น

### 2. `/opennative compile` แปลง CLAUDE.md เป็นอังกฤษให้ agent อ่าน

CLAUDE.md ถูกโหลดทุก session ถ้าเขียนเป็นภาษาไทยก็จ่ายส่วนต่างทุกครั้ง

| | คุณแก้ไฟล์นี้ | agent อ่านไฟล์นี้ |
|---|---|---|
| ไฟล์ | [`CLAUDE.th.md`](examples/compile/CLAUDE.th.md) | [`CLAUDE.md`](examples/compile/CLAUDE.md) |
| ขนาดบน Claude | 1,195 token | **682 token (−43%)** |

มี script คอยตรวจ ถ้าโค้ด path ตัวเลข หรือ URL หายไปแม้แต่ตัวเดียวจะไม่ผ่าน และถ้าคุณแก้ไฟล์ต้นฉบับทีหลัง
OpenNative จะเตือนตอนเปิด session ถัดไป ใช้กับ AGENTS.md และไฟล์ rules ได้ด้วย

### 3. `/opennative tax` ดูว่า token หายไปไหน

อ่านประวัติ Claude Code ของคุณเองย้อนหลัง 30 วัน แล้วบอกว่าใช้ไปกับข้อความที่ไม่ใช่ภาษาอังกฤษเท่าไร
แยกเป็นคำสั่งของคุณ คำตอบ งานเบื้องหลัง และไฟล์ที่ agent อ่าน ทำงานในเครื่องคุณทั้งหมด ไม่ส่งข้อมูลออกไปไหน

### คำสั่งทั้งหมด

| คำสั่ง | |
|---|---|
| `/opennative` | เปิดใช้ใน session นี้ สำหรับภาษาที่ตรวจจับเองไม่ได้ เช่น สเปนหรือฝรั่งเศส |
| `/opennative off` | ปิดใน session นี้ |
| `/opennative compile [ไฟล์]` | สร้าง CLAUDE.md, AGENTS.md หรือไฟล์ rules ฉบับภาษาอังกฤษ |
| `/opennative tax` | ดู token tax ใน session ของคุณเอง |

## Token tax คืออะไร

Tokenizer หั่นบางภาษาเป็นชิ้นย่อยมากกว่าภาษาอังกฤษหลายเท่า และเราจ่ายเงินตามจำนวนชิ้น กราฟนี้คือข้อความเดียวกัน
ที่นักแปลมืออาชีพแปลไว้ นับด้วยโมเดลจริง

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/languages-dark.svg">
    <img src="assets/languages-light.svg" width="900" alt="จำนวน token เทียบกับภาษาอังกฤษบน Claude: พม่า 5.09 เท่า ลาว 3.70 เขมร 3.27 ไทย 2.73 ฮินดี 2.29 อาหรับ 1.90 เวียดนาม 1.89 เกาหลี 1.62 รัสเซีย 1.41 สเปน 1.41 จีน 1.23 ญี่ปุ่น 1.21">
  </picture>
</p>

แต่ละโมเดลก็ต่างกันมาก:

| เทียบกับภาษาอังกฤษ | ไทย | เวียดนาม | เกาหลี | ฮินดี | ญี่ปุ่น | จีน |
|---|--:|--:|--:|--:|--:|--:|
| Claude | 2.73x | 1.89x | 1.62x | 2.29x | 1.21x | 1.23x |
| MiniMax M3.1 Flash | 4.73x | 2.82x | 1.30x | 3.10x | 1.02x | 1.00x |
| GLM-5.4 | 4.12x | 1.46x | 1.92x | 4.51x | 1.41x | 1.06x |
| Kimi K3.1 Pro | 3.50x | 2.83x | 1.99x | 2.95x | 1.53x | 0.98x |
| Mistral Large 4 | 2.34x | 1.40x | 1.38x | 1.66x | 1.50x | 1.29x |
| gpt-oss-120b | 1.96x | 1.49x | 1.47x | 1.64x | 1.55x | 1.32x |
| DeepSeek V4.1 Flash | 1.84x | 2.15x | 1.67x | 2.96x | 1.35x | 1.04x |
| Qwen4 35B | 1.25x | 1.32x | 1.21x | 2.09x | 1.19x | 1.01x |

Claude Opus 5.6, Sonnet 5.6 และ Haiku 5.5 นับได้เท่ากัน ข้อมูลครบทั้ง 12 ภาษาอยู่ใน
[`token-tax.json`](benchmarks/results/token-tax.json)

## คำถามที่น่าจะสงสัย

**ทำไมไม่แปล prompt เป็นอังกฤษก่อนส่ง**<br>
Hook ของ Claude Code เพิ่มข้อความเข้าไปใน prompt ได้ แต่แทนที่ไม่ได้ และกว่าโมเดลจะได้อ่าน skill ตัว prompt
ก็ถูกนับ token ไปแล้ว อีกอย่าง prompt เป็นส่วนเล็ก ใน session ที่เราทดสอบ prompt มีตัวอักษรไทย 800 ตัว
ส่วนคำตอบมี 5,551 ตัว OpenNative เลยเน้นที่คำตอบกับไฟล์ที่โหลดทุก session

**ข้อความบนหน้าจอจะกลายเป็นอังกฤษไหม**<br>
ไม่ ข้อความที่อยู่ในตัวโปรดักต์จะอยู่ในภาษาเดิม ชุดทดสอบตรวจเรื่องนี้ด้วยข้อความ error ภาษาไทยแบบตรงทุกตัวอักษร

**กิน context เพิ่มเท่าไร**<br>
ประมาณ 420 token ครั้งเดียวต่อ session และเฉพาะหลังจากพิมพ์ภาษาอื่นที่ไม่ใช่อังกฤษครั้งแรก ถ้าบทสนทนาถูก compact
จะโหลดใหม่อีกครั้ง ส่วนคำอธิบายสั้นๆ ของ skill จะอยู่ในรายการเสมอเหมือน skill ทั่วไป

## วัดเองได้

```bash
npm test                                      # ใช้แค่ Node 20 ขึ้นไป
pip install tokenizers tiktoken regex
python benchmarks/token_tax.py                # จำนวน token แยกตามภาษาและโมเดล
python benchmarks/ab.py --model opus --runs 5 # ทดสอบ A/B: รัน 10 session จริง คิดโควตาของคุณ
```

ตัวเลขและกราฟในหน้านี้มาจาก [`benchmarks/results`](benchmarks/results) ซึ่งมีคำตอบเต็มของทั้งสองฝั่งให้ดูด้วย

## มาช่วยกันทำ

สิ่งที่ช่วยได้มาก: ผล A/B ในภาษาของคุณ กฎที่หายไปตอน `compile` หรือภาษาที่ควรตรวจจับเพิ่ม
[เปิด issue](https://github.com/Kanompung1988/OpenNative/issues) หรือส่ง pull request ได้เลย ตัว skill มีแค่
[SKILL.md](skills/opennative/SKILL.md) กับ [script](skills/opennative/scripts/opennative.mjs) อย่างละไฟล์

## License

[MIT](LICENSE) ข้อความที่ใช้นับ token มาจาก [NTREX-128](https://github.com/MicrosoftTranslator/NTREX)
ของ Microsoft ซึ่งจะดาวน์โหลดตอนรัน benchmark
