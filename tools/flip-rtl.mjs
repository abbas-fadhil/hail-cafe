import rtlcss from 'rtlcss';import fs from 'fs';
const [,,i,o]=process.argv;fs.writeFileSync(o,rtlcss.process(fs.readFileSync(i,'utf8')));
