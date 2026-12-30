/* Offline stand-in for the iNaturalist answers used by v4/wild.js. Every count, place, date and person is invented; names are deliberately
   the longest kind so that text-fit.py meets the worst case. Load it before index.html runs. */
(()=>{
  const real=window.fetch.bind(window),S=[[3729,'Platalea minor','黑面琵鷺','Paruh-Sendok Muka-Hitam Asia Timur','Aves','platalea'],[4835,'Himantopus himantopus','高蹺鴴','Gagang-Bayam Belang','Aves','himantopus'],[12021,'Motacilla alba','白鶺鴒','Kicuit Kelabu Punggung-Putih','Aves','alba'],[4954,'Ardea cinerea','蒼鷺','Cangak Abu','Aves','cinerea'],[999001,'Longissima nominis exemplaris','臺灣特有長名稱測試小型齧齒類動物','Hewan Pengerat Kecil Endemik Taiwan','Mammalia','hipposideros'],[999002,'Brevis','鴨','Itik','Aves','crecca']],
    F=[[348466,'Operculina turpethum','盒果藤','Tumbuhan Merambat Berbunga Putih','Plantae','pieris'],[999003,'Bidens alba var. radiata exemplaris','大花咸豐草','Ketul Putih Berbunga Besar','Plantae','pieris']];
  const pic=f=>({id:1,url:location.origin+'/wild/f/'+f+'.webp',license_code:'cc-by-nc-sa',original_dimensions:{width:480,height:600}});
  const answer=(path,q)=>{
    const zh=q.get('locale')!=='id',list=q.get('iconic_taxa')==='Plantae'||q.get('term_id')?F:S,tax=s=>({id:s[0],name:s[1],preferred_common_name:zh?s[2]:s[3],iconic_taxon_name:s[4],ancestor_ids:[s[0]],default_photo:{url:pic(s[5]).url,license_code:'cc-by-nc-sa',attribution:'(c) Example'}});
    if(path.includes('species_counts'))return{total_results:1234,results:list.map((s,i)=>({count:1288-i*97,taxon:tax(s)}))};
    const now=Date.now(),row=(s,i)=>{const t=new Date(now-i*7.3*36e5),d=new Date(t-t.getTimezoneOffset()*6e4).toISOString();return{id:i,uuid:String(i),observed_on:d.slice(0,10),time_observed_at:d.slice(0,19)+'+08:00',observed_on_details:{hour:t.getHours(),month:t.getMonth()+1},location:(23.32+Math.sin(i*2.4)*.3)+','+(120.26+Math.cos(i*2.4)*.28),obscured:i%5===0,place_guess:'',faves_count:i%4,user:{login:'example_observer',name:'Example Observer With A Long Name'},taxon:tax(s),photos:[pic(s[5])]}};
    const ids=(q.get('taxon_id')||'').split(',').map(Number).filter(Boolean),who=ids.length?[...S,...F].filter(s=>ids.includes(s[0])):list,out=[];for(let i=0;i<Math.max(60,who.length*4);i++)out.push(row(who[i%who.length],i));return{total_results:12345,results:out};
  };
  window.fetch=(u,o)=>{const s=String(u&&u.url||u);if(!s.startsWith('https://api.inaturalist.org/v2/'))return real(u,o);const x=new URL(s);return Promise.resolve(new Response(JSON.stringify(answer(x.pathname,x.searchParams)),{status:200,headers:{'content-type':'application/json'}}))};
})();
