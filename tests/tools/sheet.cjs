const sharp=require("/workspace/projects/ev-landing/node_modules/sharp");const fs=require("fs");const path=require("path");
// usage: node sheet.cjs dir prefix out cols scale
(async()=>{const [dir,prefix,out,cols="6",scale="0.5"]=process.argv.slice(2);const order=["ust","hikaye_0_05","hikaye_0_35","hikaye_0_6","hikaye_0_95","teknik","menzil","yapilandir","galeri","basin","surus","_site-footer"];
const files=order.map(o=>path.join(dir,prefix+"-"+o+".png")).filter(f=>fs.existsSync(f));const m=await sharp(files[0]).metadata();const w=Math.round(m.width*+scale),h=Math.round(m.height*+scale);const c=+cols;const tiles=[];
for(let i=0;i<files.length;i++){tiles.push({input:await sharp(files[i]).resize(w,h).png().toBuffer(),left:(i%c)*(w+8),top:Math.floor(i/c)*(h+8)});}
await sharp({create:{width:c*(w+8),height:Math.ceil(files.length/c)*(h+8),channels:3,background:"#f0f"}}).composite(tiles).jpeg({quality:80}).toFile(out);})();