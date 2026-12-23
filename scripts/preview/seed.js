// Synthetic roster only. Runs before the app scripts.
(()=>{
  try{
    if(!localStorage.getItem('sb_c')){
      localStorage.setItem('sb_c',JSON.stringify({rt:'4on2off',pos:1,ep:true,unit:'研磨股C班'}));
      localStorage.setItem('sb_l','zh');window.__coach||localStorage.setItem('myshift.board.hint.v1','1');localStorage.setItem('myshift.guide.v1.preview-uid','1');
      localStorage.setItem('sb_account_uid','preview-uid');
    }
  }catch(e){}
})();
