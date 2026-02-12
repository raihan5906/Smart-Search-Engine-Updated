import { execSync, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// Using 'any' for req and res to bypass missing types for NextApiRequest/NextApiResponse and process
export default function handler(req: any, res: any) {
    if (req.method !== 'POST') return res.status(405).end();
    
    const { action, payload } = req.body;
    
    const cFile = path.join((process as any).cwd(), 'services', 'dsaLogic.c');
    
    // Explicitly place the binary in the local project root instead of an OS temp folder
    // This perfectly solves the MSYS2 /tmp/ directory mismatch issue with native ld.exe
    const isWin = process.platform === 'win32';
    const binFile = path.join((process as any).cwd(), isWin ? 'dsaLogic.exe' : 'dsaLogic.bin');

    try {
        // Compile the C source if it's missing or if it has been updated
        if (!fs.existsSync(binFile) || fs.statSync(cFile).mtimeMs > fs.statSync(binFile).mtimeMs) {
            execSync(`gcc "${cFile}" -o "${binFile}"`);
        }
        
        // Execute the binary natively and pass args securely via array
        const output = execFileSync(binFile, [action, payload || '']).toString();
        
        res.status(200).json(JSON.parse(output));
    } catch (e: any) {
        console.error("C Engine Compiler/Execution Fault:", e.stderr?.toString() || e.message);
        res.status(500).json({ error: 'C Engine Processing Fault' });
    }
}