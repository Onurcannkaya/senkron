import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src', 'App.jsx');
let code = fs.readFileSync(filePath, 'utf8');

const replacements = {
    'bg-zinc-950': 'bg-slate-50',
    'bg-zinc-900': 'bg-white',
    'border-zinc-800': 'border-slate-200',
    'bg-zinc-800': 'bg-slate-100',
    'bg-zinc-700': 'bg-slate-200',
    'text-zinc-100': 'text-slate-900',
    'text-zinc-100/': 'text-slate-900/',
    'text-zinc-200': 'text-slate-800',
    'text-zinc-300': 'text-slate-700',
    'text-zinc-400': 'text-slate-500',
    'text-zinc-500': 'text-slate-500',
    'text-zinc-600': 'text-slate-400',
    'text-zinc-700': 'text-slate-300',
    'bg-amber-500': 'bg-sky-500',
    'hover:bg-amber-400': 'hover:bg-sky-600',
    'hover:bg-amber-500': 'hover:bg-sky-600',
    'text-amber-500': 'text-sky-600',
    'border-amber-500': 'border-sky-500',
    'border-amber-700': 'border-sky-300',
    'ring-amber-500': 'ring-sky-500',
    'shadow-amber-500': 'shadow-sky-500/50',
    'text-zinc-950': 'text-white'
};

for (const [key, val] of Object.entries(replacements)) {
    const regex = new RegExp(key.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'g');
    code = code.replace(regex, val);
}

fs.writeFileSync(filePath, code, 'utf8');
console.log('App.jsx has been updated to the light theme structure!');
