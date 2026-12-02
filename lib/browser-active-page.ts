import type {Browser,Page} from 'playwright-core';
type Scope={browser:Browser;activePageUrl?:string};
const active=new WeakMap<Browser,Page>();
const observed=new WeakSet<Page>();
/** All worker, preview, secure-entry and approval paths share one task page. */
export function activeBrowserPage(session:Scope|undefined|null):Page|undefined{
 if(!session)return;
 const pages=session.browser.contexts()[0]?.pages().filter(p=>!p.isClosed())||[];
 const cached=active.get(session.browser);
 const selected=cached&&!cached.isClosed()?cached:pages.find(p=>p.url()===session.activePageUrl)||pages.at(-1);
 const select=(page:Page)=>{active.set(session.browser,page);session.activePageUrl=page.url();watch(page);};
 const watch=(page:Page)=>{if(observed.has(page))return;observed.add(page);
  page.on('popup',popup=>{if(active.get(session.browser)===page)select(popup);});
  page.on('framenavigated',frame=>{if(frame===page.mainFrame()&&active.get(session.browser)===page)session.activePageUrl=page.url();});
 };
 if(selected)select(selected);
 return selected;
}
