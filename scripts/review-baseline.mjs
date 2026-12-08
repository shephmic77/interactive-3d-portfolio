import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** Materialize the reversible pre-overhaul checkpoint without touching the working tree. */
export async function reviewBaseline() {
  const directory=await mkdtemp(path.join(os.tmpdir(),'reef-review-'));
  const files=['src/aquarium.ts','src/project-names.json','src/project-content.ts',
    'src/project-briefs.ts','src/assets/realm-gawain.png','src/assets/realm-gawain-combat.png',
    'src/assets/realm-planner.png','output/pdf/Michael_Shepherd_Resume.pdf'];
  for(const file of files){
    let data;
    try{data=execFileSync('git',['show',`e1d7669:${file}`],{maxBuffer:8*1024*1024});}
    catch(error){throw new Error('The review baseline commit e1d7669 is required. Run from the original Reef checkout.',{cause:error});}
    const target=path.join(directory,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,data);
  }
  return directory;
}
