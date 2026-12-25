<p align="center">
  <a href="#ติดตั้ง"><img src="assets/banner-th.png" alt="OpenNative พิมพ์ไทยเหมือนเดิม ใช้ token น้อยลง กฎข้อเดียวกันใช้ 49 token ในภาษาไทย และ 18 token ในภาษาอังกฤษบน Claude" width="100%"></a>
</p>

<h3 align="center">สั่งงาน AI เป็นภาษาไทยได้เหมือนเดิม</h3>

<p align="center">
  บน Claude ข้อความภาษาไทยใช้ token ราว 2.7 เท่าของภาษาอังกฤษ OpenNative ยังตอบเป็นภาษาไทยเหมือนเดิม<br>
  แต่กระชับขึ้น และแปลง CLAUDE.md ของคุณเป็นฉบับภาษาอังกฤษให้ agent อ่านได้
</p>

<p align="center">
  <a href="#ติดตั้ง"><img alt="ติดตั้ง 2 บรรทัด" src="https://img.shields.io/badge/install-2%20lines-D2461A?style=for-the-badge"></a>
  <a href="README.md"><img alt="Read in English" src="https://img.shields.io/badge/read%20in-English-257DE0?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/Kanompung1988/OpenNative/test.yml?branch=main&style=flat-square&label=tests&color=2f8f5b">
  <img alt="Languages detected: 11" src="https://img.shields.io/badge/auto--detects-11%20languages-257DE0?style=flat-square">
  <img alt="Dependencies: none" src="https://img.shields.io/badge/dependencies-0-257DE0?style=flat-square">
  <img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-D2461A?style=flat-square">
  <img alt="Agent skill" src="https://img.shields.io/badge/agent-skill-D2461A?style=flat-square">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-45566A?style=flat-square">
</p>

<p align="center">
  <a href="#ติดตั้ง"><b>ติดตั้ง</b></a> &nbsp;·&nbsp;
  <a href="#ดูความต่าง"><b>ดูความต่าง</b></a> &nbsp;·&nbsp;
  <a href="#ทำอะไรให้บ้าง"><b>ทำอะไรให้บ้าง</b></a> &nbsp;·&nbsp;
  <a href="#ผลทดสอบ"><b>ผลทดสอบ</b></a> &nbsp;·&nbsp;
  <a href="#token-tax-คืออะไร"><b>Token tax</b></a> &nbsp;·&nbsp;
  <a href="#ทำงานยังไง"><b>ทำงานยังไง</b></a> &nbsp;·&nbsp;
  <a href="#คำถามที่น่าจะสงสัย"><b>คำถาม</b></a>
</p>

> [!NOTE]
> **คาดหวังอะไรได้** ใน session ภาษาไทยสองชุดที่เราทดสอบบน Claude Opus ค่าใช้จ่ายลดลง 13% และ 15% และโค้ดที่ได้ผ่านการตรวจเท่ากัน จะคุ้มเมื่อคุยกันยาว ถ้าสั่งสั้นๆ ครั้งเดียวจบ กฎของ skill เองอาจแพงกว่าที่ประหยัดได้ [ดูผลและข้อจำกัดทั้งหมด](#ผลทดสอบ)

---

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

| | Claude Code | Codex, Cursor และตัวอื่น |
|---|---|---|
| **เปิดเอง** | ใช่ ตั้งแต่คำสั่งแรกที่พิมพ์ใน 11 ภาษาที่รองรับ | เมื่อ agent เห็นว่าเข้ากับงาน หรือเมื่อเรียกชื่อ skill |
| **คำสั่ง** | `/opennative`, `off`, `compile`, `tax` | บอกเป็นประโยคได้เลย ส่วน `tax` อ่านได้เฉพาะประวัติของ Claude Code |
| **ทดสอบแล้ว** | ใช้ใน session จริง ผลอยู่ด้านล่าง | ลองแค่การติดตั้ง [ใช้แล้วเป็นยังไงบอกเราได้](https://github.com/Kanompung1988/OpenNative/issues) |

## ดูความต่าง

คำสั่งเดียวกัน โปรเจกต์เดียวกัน บน Claude Opus นี่คือคำตอบที่ยาวระดับกลางของแต่ละฝั่งจากชุดทดสอบ ไม่ได้แก้สักคำ

<p align="center">
  <img src="assets/reply-th.png" alt="คำตอบจริงสองแบบต่อคำสั่งเดียวกัน ไม่ใช้ OpenNative ยาว 547 ตัวอักษรไทยและมีตารางที่ทวนคำสั่ง ใช้ OpenNative ยาว 339 ตัวอักษรและยังมีคำเตือนสองข้อเดิม" width="100%">
</p>

ตารางที่ทวนคำสั่งหายไป แต่คำเตือนสองข้อ เรื่องเบอร์ที่มีขีดกับการเช็กอีเมลแบบหลวมๆ ยังอยู่ครบ

## ทำอะไรให้บ้าง

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/compile-th.png" alt="บางส่วนของ CLAUDE.md ภาษาไทยขนาด 1,195 token และฉบับภาษาอังกฤษขนาด 682 token">
      <p><b><code>/opennative compile</code></b><br>
      CLAUDE.md ถูกโหลดทุก session คุณเขียนเป็นภาษาไทยต่อไปได้ แล้วให้ agent อ่านฉบับภาษาอังกฤษแทน ใน<a href="examples/compile">ตัวอย่างนี้</a>ทั้งไฟล์เล็กลง 43%</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/tax.png" alt="ผลของ /opennative tax จาก session ทดสอบหนึ่งรอบ">
      <p><b><code>/opennative tax</code></b><br>
      ดูว่า token ของคุณหมดไปกับข้อความที่ไม่ใช่ภาษาอังกฤษเท่าไร และอยู่ตรงไหนบ้าง อ่านประวัติ Claude Code ในเครื่องคุณเท่านั้น ไม่ส่งข้อมูลออกไปไหน ในภาพคือ session ทดสอบของเรา</p>
    </td>
  </tr>
</table>

| ส่วนไหน | ใช้ภาษาอะไร |
|---|---|
| **คำตอบถึงคุณ** | ภาษาไทย ขึ้นต้นด้วยผลลัพธ์ |
| **แผนงาน โน้ต คำสั่งให้ subagent** | อังกฤษ |
| **ข้อความบนหน้าจอของโปรดักต์** | ไม่เปลี่ยน ปุ่มที่ต้องเขียนว่า `"ยืนยันรับเงิน"` ก็ยังเขียนแบบนั้น |
| **ชื่อตัวแปร path คำสั่ง error ตัวเลข** | คัดลอกตรงทุกตัวอักษร |
| **Comment และ commit** | ตามที่ repo ของคุณใช้อยู่ |

`compile` มี script คอยตรวจ ถ้าโค้ด path ตัวเลข หรือ URL หายไปแม้แต่ตัวเดียวจะไม่ผ่าน และถ้าคุณแก้ไฟล์ต้นฉบับทีหลัง OpenNative จะเตือนตอนเปิด session ถัดไป ใช้กับ AGENTS.md และไฟล์ rules ได้ด้วย

| คำสั่ง | |
|---|---|
| `/opennative` | เปิดเอง สำหรับภาษาที่ตรวจจับไม่ได้ เช่น สเปนหรือฝรั่งเศส |
| `/opennative off` | ปิดใน session นี้ |
| `/opennative compile [ไฟล์]` | สร้าง CLAUDE.md, AGENTS.md หรือไฟล์ rules ฉบับภาษาอังกฤษ |
| `/opennative tax` | ดู token tax ใน session ของคุณเอง |

## ผลทดสอบ

เราทดสอบ session เขียนโค้ดภาษาไทยใน Claude Code สองชุด ชุดละ 5 รอบทั้งแบบใช้และไม่ใช้ OpenNative ชุดแรกเป็นโปรเจกต์ JavaScript 7 คำสั่ง ซึ่งใช้ตอนพัฒนา skill ด้วย ชุดที่สองเป็นโปรเจกต์ Python 6 คำสั่ง เขียนขึ้นหลัง skill เสร็จแล้วและไม่เคยใช้ปรับ skill เลย แล้วใช้ script ตรวจว่าโค้ดที่ได้ถูกต้อง

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/result-dark.svg">
    <img src="assets/result-light.svg" width="100%" alt="ชุด Python บน Claude Opus: ค่าใช้จ่ายลด 13% จาก $0.54 เหลือ $0.47 output token ลด 20% จาก 11,660 เหลือ 9,300 เวลาลด 18% จาก 94 เหลือ 77 วินาที ผ่านการตรวจ 50 จาก 50 ข้อทั้งสองฝั่ง">
  </picture>
</p>

<p align="center"><sub>ชุด Python บน Claude Opus 5.6</sub></p>

| เมื่อใช้ OpenNative | ค่าใช้จ่าย | Output token | ภาษาไทยในคำตอบ | เวลา | ผ่านการตรวจ |
|---|--:|--:|--:|--:|--:|
| **Opus 5.6** ชุด Python | **−13%** | **−20%** | **−26%** | **−18%** | 50/50 ทั้งสองฝั่ง |
| **Opus 5.6** ชุด JavaScript | **−15%** * | **−23%** | **−30%** | **−16%** * | 40/40 ทั้งสองฝั่ง |
| **Haiku 5.5** ชุด Python | −7% | −11% | −19% | −6% | 50/50 ทั้งสองฝั่ง |
| **Haiku 5.5** ชุด JavaScript | −4% | −11% | −21% | −9% | 40/40 ทั้งสองฝั่ง |

<sub>* ไม่นับ 2 จาก 5 รอบของฝั่งที่ไม่ใช้ skill เพราะเริ่มด้วย prompt cache ว่าง จึงช้ากว่าและแพงกว่าราว $0.20 ถ้านับด้วย ค่าใช้จ่ายจะลดลง 26% และเวลาลดลง 18% ซึ่งเป็นตัวเลขที่หน้านี้เคยแสดง</sub>

ที่ประหยัดได้มาจากคำตอบที่สั้นลงเกือบทั้งหมด เพราะ Claude ทำงานเป็นภาษาอังกฤษอยู่แล้ว ตอนไม่ใช้ skill มีภาษาไทยใน tool call แค่ 102 ถึง 240 ตัวอักษรต่อ session เทียบกับในคำตอบที่มีมากกว่า 5,000

บน Opus ทุกรอบที่ใช้ OpenNative มีค่าใช้จ่ายและ output token น้อยกว่าทุกรอบที่ไม่ใช้ ทั้งสองชุด

**สั่งแค่ "ตอบสั้นๆ" ไม่ได้เหรอ**

ได้ และประหยัดได้พอกัน เราทดสอบด้วยคำสั่งบรรทัดเดียวว่า `ตอบสั้นๆ กระชับ เป็นภาษาไทย` และผ่านการตรวจครบเท่ากัน (ชุด JavaScript รันทีหลังในวันเดียวกัน ไม่ได้รันพร้อมกัน)

| Output token ลดลง | OpenNative | "ตอบสั้นๆ" |
|---|--:|--:|
| Opus 5.6 ชุด Python | −20% | −20% |
| Opus 5.6 ชุด JavaScript | −23% | −22% |
| Haiku 5.5 ชุด Python | −11% | **−31%** |

สิ่งที่ OpenNative เพิ่มให้คือส่วนที่เหลือ มันเปิดเองไม่ต้องคอยสั่ง มี `compile` กับ `tax` และเวลาอยากได้รายละเอียดก็ตัดน้อยกว่า ตอนขอคำอธิบายทีละขั้นบน Opus มันเขียนมา 1,386 ตัวอักษรไทย ส่วนคำสั่ง "ตอบสั้นๆ" ได้ 1,191 และ Claude เปล่าๆ ได้ 1,524

**สิ่งที่ตัวเลขพวกนี้ไม่ได้บอก**

- **งานสั้นๆ** กฎของ skill ใช้ 423 token ครั้งเดียวต่อ session ถ้าสั่งครั้งเดียวจบอาจแพงกว่าที่ประหยัดได้
- **โปรเจกต์ของคุณ** สองชุดนี้เป็นโปรเจกต์เล็ก ภาษาไทย และสองโมเดล [ลองวัดเองได้](#วัดเองได้)

## Token tax คืออะไร

Tokenizer หั่นภาษาส่วนใหญ่เป็นชิ้นย่อยมากกว่าภาษาอังกฤษ และเราจ่ายเงินตามจำนวนชิ้น กราฟนี้คือข้อความเดียวกันที่นักแปลมืออาชีพแปลไว้ นับด้วยโมเดลจริง

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/languages-dark.svg">
    <img src="assets/languages-light.svg" width="100%" alt="จำนวน token เทียบกับภาษาอังกฤษบน Claude: พม่า 5.09 เท่า ลาว 3.70 เขมร 3.27 ไทย 2.73 ฮินดี 2.29 อาหรับ 1.90 เวียดนาม 1.89 เกาหลี 1.62 รัสเซีย 1.41 สเปน 1.41 จีน 1.23 ญี่ปุ่น 1.21">
  </picture>
</p>

<details>
<summary><b>แต่ละโมเดลก็ต่างกัน ดูเทียบ 8 โมเดล</b></summary>
<br>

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

Claude Opus 5.6, Sonnet 5.6 และ Haiku 5.5 นับได้เท่ากัน ข้อมูลครบทั้ง 12 ภาษาอยู่ใน [`token-tax.json`](benchmarks/results/token-tax.json)

</details>

## ทำงานยังไง

```mermaid
flowchart LR
  P["คำสั่งของคุณ<br/>ภาษาไทย"] --> H{"Hook เช็กว่าเป็น<br/>1 ใน 11 ภาษาไหม"}
  H -->|ไม่ใช่| Z["ไม่โหลดอะไร"]
  H -->|"ใช่ และเป็นครั้งแรก"| R["ใส่กฎเพิ่ม<br/>423 token ครั้งเดียว"]
  R --> W["Agent ทำงาน<br/>เป็นภาษาอังกฤษ"]
  S["CLAUDE.th.md<br/>คุณแก้ไฟล์นี้"] -->|"/opennative compile"| B["CLAUDE.md<br/>ภาษาอังกฤษ"]
  B --> W
  W --> C["โค้ดของคุณ<br/>ชื่อและข้อความบนจอคงเดิม"]
  W --> A["คำตอบสั้นๆ<br/>เป็นภาษาไทย"]
```

ตัว skill มีแค่ [SKILL.md](skills/opennative/SKILL.md) กับ [script](skills/opennative/scripts/opennative.mjs) อย่างละไฟล์ และมี [hook](hooks/opennative.mjs) เล็กๆ คอยเปิดให้ ไม่มี server และไม่ต้องสมัครอะไร

## คำถามที่น่าจะสงสัย

**ทำไมไม่แปล prompt เป็นอังกฤษก่อนส่ง**<br>
เพราะ prompt เป็นส่วนเล็ก ใน session ที่เราทดสอบ prompt มีตัวอักษรไทย 800 ตัว ส่วนคำตอบมี 5,551 ตัว OpenNative เลยเน้นที่คำตอบกับไฟล์ที่โหลดทุก session

**ข้อความบนหน้าจอจะกลายเป็นอังกฤษไหม**<br>
ไม่ ข้อความที่อยู่ในตัวโปรดักต์จะอยู่ในภาษาเดิม ชุดทดสอบตรวจเรื่องนี้ด้วยข้อความ error ภาษาไทยแบบตรงทุกตัวอักษร

**กิน context เพิ่มเท่าไร**<br>
423 token ครั้งเดียวต่อ session และเฉพาะหลังจากพิมพ์ภาษาอื่นที่ไม่ใช่อังกฤษครั้งแรก ถ้าบทสนทนาถูก compact จะโหลดใหม่อีกครั้ง ส่วนคำอธิบายสั้นๆ ของ skill จะอยู่ในรายการเสมอเหมือน skill ทั่วไป

## วัดเองได้

```bash
npm test                                      # ใช้แค่ Node 20 ขึ้นไป
pip install tokenizers tiktoken regex
python benchmarks/token_tax.py                # จำนวน token แยกตามภาษาและโมเดล
python benchmarks/ab.py --session session-2   # ทดสอบ A/B: รัน 15 session จริง คิดโควตาของคุณ
```

ตัวเลขและกราฟในหน้านี้มาจาก [`benchmarks/results`](benchmarks/results) ซึ่งมีคำตอบเต็มของทั้งสองฝั่งให้ดูด้วย

## มาช่วยกันทำ

สิ่งที่ช่วยได้มาก: ผล A/B ในภาษาของคุณ กฎที่หายไปตอน `compile` ภาษาที่ควรตรวจจับเพิ่ม หรือผลการใช้ใน Codex กับ Cursor [เปิด issue](https://github.com/Kanompung1988/OpenNative/issues) หรือส่ง pull request ได้เลย

## License

[MIT](LICENSE) ข้อความที่ใช้นับ token มาจาก [NTREX-128](https://github.com/MicrosoftTranslator/NTREX) ของ Microsoft ซึ่งจะดาวน์โหลดตอนรัน benchmark
