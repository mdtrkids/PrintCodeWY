(function(root){
  const normalizeHeader=value=>String(value??'').normalize('NFKC').replace(/[\s\uFEFF\u200B_-]/g,'').toLowerCase();
  const headers=new Set(['code','รหัส','รหัสโค้ด','โค้ด']);
  function findHeader(rows){
    for(let row=0;row<rows.length;row++){
      const column=rows[row].findIndex(value=>headers.has(normalizeHeader(value)));
      if(column>=0)return {row,column,label:String(rows[row][column]).trim()};
    }return null;
  }
  function cleanCode(value){return String(value??'').trim().replace(/^'/,'');}
  function extract(rows,header,column,dedupe){
    const codes=[],seen=new Set();let blanks=0,duplicates=0;
    for(const row of rows.slice(header+1)){
      const code=cleanCode(row[column]);if(!code){blanks++;continue;}
      if(seen.has(code)){duplicates++;if(dedupe)continue;}seen.add(code);codes.push(code);
    }return {codes,blanks,duplicates};
  }
  function lotName(year,number){
    const y=Number(year),n=Number(number);
    if(!Number.isInteger(y)||y<2000||y>2099||!Number.isInteger(n)||n<1||n>9999)return '';
    return 'WY'+String(y).slice(-2)+' LOT.'+String(n).padStart(2,'0');
  }
  function csv(codes,exp,lot,purpose,excelMode=false){
    const quote=v=>'"'+String(v).replace(/"/g,'""')+'"';
    const codeValue=c=>excelMode&&/^\d+$/.test(c)?'="'+c+'"':c;
    return '\uFEFF'+[['CODE','EXP','Lot','ใช้สำหรับ'],...codes.map(c=>[codeValue(c),exp,lot,purpose])].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
  }
  root.CodeExport={findHeader,cleanCode,extract,lotName,csv};if(typeof module!=='undefined')module.exports=root.CodeExport;
})(typeof window!=='undefined'?window:globalThis);
