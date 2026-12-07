/** La portada exige imagen y datos; el catálogo conserva el resto de fichas. */
export function featuredEvents(items,limit=10) {
  const seen=new Set();
  return items.filter(item=>{
    if(!item.title?.trim()||!item.venue?.trim()||!item.district?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(item.date||''))return false;
    try {const image=new URL(item.image_url);if(image.protocol!=='https:'||image.username||image.password)return false;}catch{return false;}
    const title=item.title.trim().toLocaleLowerCase('es');
    if(seen.has(title))return false;seen.add(title);return true;
  }).slice(0,limit);
}
