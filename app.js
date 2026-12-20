const $=id=>document.getElementById(id);
let sourceRows=[],mapping=null,codes=[],loading=false,revision=0;
const purpose=()=>document.querySelector('input[name=purpose]:checked').value;
const expiryText=()=>$('expiry').value.split('-').reverse().join('/');
const currentYear=new Date().getFullYear();
$('lot-year').value=currentYear;
let defaultExpiry=currentYear+'-12-31';
$('expiry').value=defaultExpiry;
function refresh(){
  $('lot').value=$('lot-year').validity.valid&&$('lot-number').validity.valid?CodeExport.lotName($('lot-year').value,$('lot-number').value):'';
  const data=mapping?CodeExport.extract(sourceRows,mapping.row,mapping.column,$('dedupe').checked):{codes:[],blanks:0,duplicates:0};
  codes=data.codes;$('count').textContent=codes.length.toLocaleString('th-TH')+' รายการ';
  $('rows').replaceChildren();
  for(const code of codes.slice(0,100)){
    const tr=document.createElement('tr');
    for(const value of [code,expiryText()||'—',$('lot').value||'—',purpose()]){const td=document.createElement('td');td.textContent=value;tr.append(td);}
    $('rows').append(tr);
  }
  $('empty').hidden=codes.length>0;
  $('stats').textContent=codes.length?'แสดง '+Math.min(codes.length,100)+' จาก '+codes.length.toLocaleString('th-TH')+' รายการ · ช่องว่าง '+data.blanks+' · CODE ซ้ำ '+data.duplicates+($('dedupe').checked?' (ตัดออกแล้ว)':''):'แสดงตัวอย่างสูงสุด 100 รายการ · ส่งออกครบทุกแถว';
  const valid=!loading&&codes.length>0&&$('lot').value&&$('expiry').value&&$('expiry').validity.valid;
  $('export').disabled=!valid;
  $('ready').textContent=valid?'พร้อมส่งออก '+codes.length.toLocaleString('th-TH')+' โค้ด':'อัปโหลดไฟล์และกรอกปี / No. Lot / วันหมดอายุให้ครบ';
  $('export-mode-label').textContent=$('excel-mode').checked?'โหมด Excel (มีสูตรข้อความ)':'สำหรับ BarTender';
}
$('lot-year').addEventListener('input',()=>{
  if($('lot-year').validity.valid&&$('lot-year').value){
    const next=$('lot-year').value+'-12-31';
    // Follow the selected year only while the default date is still in use.
    if($('expiry').value===defaultExpiry)$('expiry').value=next;
    defaultExpiry=next;
  }
  refresh();
});
async function loadFile(file){
  if(!file)return;
  const token=++revision;loading=true;sourceRows=[];mapping=null;
  $('import-info').hidden=true;refresh();$('file-name').textContent=file.name;
  try{
    if(!/\.xlsx?$/i.test(file.name))throw new Error('กรุณาเลือกไฟล์ .xls หรือ .xlsx');
    if(file.size>20*1024*1024)throw new Error('รองรับไฟล์ขนาดไม่เกิน 20 MB');
    if(!window.XLSX)throw new Error('โหลดตัวอ่าน Excel ไม่สำเร็จ กรุณาเปิดเว็บใหม่');
    $('status').textContent='กำลังอ่านไฟล์…';
    const buffer=await file.arrayBuffer();if(token!==revision)return;
    const text=new TextDecoder('utf-8').decode(buffer);let workbook;
    if(/^\s*(?:<|\uFEFF)/.test(text)&&/<table[\s>]/i.test(text)){
      const doc=new DOMParser().parseFromString(text,'text/html');
      const rows=Array.from(doc.querySelector('table').rows,r=>Array.from(r.cells,c=>c.textContent));
      workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(rows),'Sheet1');
    }else workbook=XLSX.read(buffer,{type:'array',cellText:true});
    let sheetName='';
    for(const name of workbook.SheetNames){
      const rows=XLSX.utils.sheet_to_json(workbook.Sheets[name],{header:1,raw:false,defval:'',blankrows:true});
      const found=CodeExport.findHeader(rows);
      if(found){sourceRows=rows;mapping=found;sheetName=name;break;}
    }
    if(!mapping)throw new Error('ไม่พบหัวคอลัมน์ CODE หรือ รหัส กรุณาตรวจสอบหัวตารางในไฟล์');
    $('import-info').textContent='อ่านคอลัมน์ “'+mapping.label+'” · ชีต '+sheetName;
    $('import-info').hidden=false;$('status').textContent='';
  }catch(error){
    sourceRows=[];mapping=null;$('import-info').hidden=true;
    $('status').textContent=error.message||'อ่านไฟล์ไม่ได้ กรุณาตรวจสอบไฟล์ Excel';
  }finally{if(token===revision){loading=false;refresh();}}
}
$('file').addEventListener('change',e=>loadFile(e.target.files[0]));
for(const id of ['lot-number','expiry','dedupe','excel-mode'])$(id).addEventListener('input',refresh);
document.querySelectorAll('[name=purpose]').forEach(el=>el.addEventListener('change',refresh));
for(const event of ['dragenter','dragover'])$('drop').addEventListener(event,e=>{e.preventDefault();$('drop').classList.add('drag');});
for(const event of ['dragleave','drop'])$('drop').addEventListener(event,e=>{e.preventDefault();$('drop').classList.remove('drag');});
$('drop').addEventListener('drop',e=>loadFile(e.dataTransfer.files[0]));
$('export').addEventListener('click',()=>{
  refresh();if($('export').disabled)return;
  const blob=new Blob([CodeExport.csv(codes,expiryText(),$('lot').value,purpose(),$('excel-mode').checked)],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Code.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});refresh();
