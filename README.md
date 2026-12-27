# พรานหิมพานต์ — source code

## วิธีรัน
แตก zip แล้วเปิด `index.html` ด้วยเบราว์เซอร์
หรือรันเซิร์ฟเวอร์ในโฟลเดอร์นี้: `python -m http.server 8000` แล้วเปิด http://localhost:8000

- ฟอนต์โหลดจาก Google Fonts ถ้าออฟไลน์จะใช้ฟอนต์ของเครื่องแทน
- เซฟเกมเก็บใน localStorage ของเบราว์เซอร์ เซฟจากเวอร์ชันบน claude.ai จะไม่ตามมา
- `<claude-share>` และ `window.claude.hot` ใช้ได้เฉพาะบน claude.ai ที่อื่นไม่มีผล

## โครงสร้าง (index.html โหลดสคริปต์ตามลำดับ ถ้าเพิ่มไฟล์ใหม่ต้องใส่ในรายการนั้นด้วย)

| ไฟล์ | หน้าที่ |
|---|---|
| index.html, style.css | โครงหน้าเว็บและธีม |
| js/main.js | ลูปหลัก ฉาก กล้อง ภารกิจ รางวัล |
| js/data.js | ข้อมูลเกมและการปรับสมดุล |
| js/player.js | การเคลื่อนที่ คอมโบ ไอเท็ม ความเสียหาย เจ้าจ๋อ |
| js/hunter.js | โมเดลพราน อาวุธ ท่าทาง |
| js/monster.js | สมองและร่างกายของอสูร |
| js/beasts.js, js/beasts2.js | โมเดลอสูรหิมพานต์ |
| js/hazards.js | คลื่น วงระเบิด กระสุน ลมหมุน บ่อพิษ |
| js/island.js, js/terrain.js | เกาะสุ่มจาก seed และผืนดินแบบ LOD |
| js/world.js, js/trees.js | ไบโอม พืชพรรณ ต้นไม้ ผา |
| js/town.js | หมู่บ้านพราน |
| js/tracks.js | รอยเท้าและม้านิลมังกร |
| js/sky.js | ท้องฟ้าและเวลาของวัน |
| js/pbr.js, js/post.js, js/noise.js | วัสดุ แสง เอฟเฟกต์ภาพ noise |
| js/rig.js | เส้นขอบหมึกและโมเดลมีกระดูก |
| js/fx.js | อนุภาค รอยดาบ ตัวเลขความเสียหาย |
| js/audio.js | เสียงและดนตรีสังเคราะห์ |
| js/input.js, js/ui.js | การควบคุมและหน้าจอ HTML |
| js/util.js | ฟังก์ชันช่วยและแอนิเมชัน |
| vendor/three.min.js | three.js r147 (MIT License) |
