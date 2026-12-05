import sys
p = 'src/components/Cloner.tsx'
content = open(p).read()

# Fix duplicates and imports
if 'import { ErrorRecovery, HealthCheck } from "./StatusPanels";' in content:
    content = content.replace('import { ErrorRecovery, HealthCheck } from "./StatusPanels";', 
                              'import { ErrorRecovery, HealthCheck } from "./StatusPanels";\nimport { type GuildSnapshot } from "../lib/cloner";')

# Ensure TreeDisplay is defined exactly once
import re
content = re.sub(r'function TreeDisplay\(.*?\}\n\n(?=function ConfirmDialog)', '', content, flags=re.DOTALL)
# Append it to the end instead to avoid duplicate implementation issues during middle-patching
content = content + """
function TreeDisplay({ snap, logs }: { snap: GuildSnapshot, logs: any[] }) {
  const cats = snap.channels.filter((c: any) => c.type === 4).sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  const nonCats = snap.channels.filter((c: any) => c.type !== 4).sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  const isCreated = (name: string) => logs.some(l => l.level === "ok" && (l.text.includes(`+ `) || l.text.includes(`v `)) && l.text.includes(name));
  return (
    <div className="rounded border border-paper3 bg-paper p-3 font-mono text-[10px] space-y-2 max-h-[300px] overflow-y-auto thin-scroll">
      {cats.map((cat: any) => (
        <div key={cat.id}>
           <div className={`uppercase ${isCreated(cat.name) ? 'text-green font-bold' : 'text-taupe'}`}>
             {isCreated(cat.name) ? "v" : ">"} {cat.name}
           </div>
           <div className="ps-4 space-y-1">
             {nonCats.filter((c: any) => c.parent_id === cat.id).map((ch: any) => (
               <div key={ch.id} className={isCreated(ch.name) ? 'text-green font-bold' : 'text-taupe/60'}>
                 {isCreated(ch.name) ? "v" : "#"} {ch.name}
               </div>
             ))}
           </div>
        </div>
      ))}
    </div>
  );
}
"""
open(p, 'w').write(content)
