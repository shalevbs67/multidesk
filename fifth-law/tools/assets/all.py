"""Rebuild every generated asset. Usage: python3 tools/assets/all.py (needs requirements.txt)."""
import os,subprocess,sys
D=os.path.dirname(os.path.abspath(__file__));P=['hero','engineer','manager','tailor','researcher','tamer','merchant','villager_a','villager_b']
J=[['textures.py'],['mats.py'],['town.py'],['map.py'],['props.py','trees'],['props.py','ground'],['props.py','nature'],['props.py','village'],['props.py','landmarks'],['dragon.py'],['dragon.py','aquaris'],['dragon.py','verdian'],['extras.py'],['fox.py'],['frontier.py'],['settle.py'],['life.py'],['verdania.py'],['more.py'],['pocket.py'],['crew.py'],['wares.py'],['kin.py'],['birds.py'],['craft.py'],['land.py'],['dig.py'],['garden.py'],['colossi.py'],['lands.py'],['estate.py'],['rise.py']]+[['beasts.py',n] for n in ('horse','stag','wolf','rabbit','otter','beaver','giant')]+[['humanoid.py',n] for n in P]
from concurrent.futures import ThreadPoolExecutor
def run(j): r=subprocess.run([sys.executable,os.path.join(D,j[0]),*j[1:]],capture_output=True,text=True);return j,r.returncode,(r.stdout.strip().splitlines() or [''])[-1],r.stderr[-600:]
bad=0
with ThreadPoolExecutor(max(1,(os.cpu_count() or 2)//2)) as ex:
    for j,c,o,e in ex.map(run,J):
        print(' '.join(j),o if c==0 else 'FAILED\n'+e);bad|=c
# worn pieces are fitted to the finished hero and dragons, so they come last
j,c,o,e=run(['gear.py']);print('gear.py',o if c==0 else 'FAILED\n'+e);bad|=c
sys.exit(1 if bad else 0)
