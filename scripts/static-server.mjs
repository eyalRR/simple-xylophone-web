import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, resolve, sep} from 'node:path';

const contentTypes = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.md': 'text/plain; charset=utf-8',
};

export async function serve(directory, {port = 0, prefix = '/'} = {}) {
    const root = resolve(directory);
    const server = createServer(async (req, res) => {
        const urlPath = new URL(req.url, 'http://localhost').pathname;
        if (urlPath === '/favicon.ico') return res.writeHead(204).end();
        try {
            if (!urlPath.startsWith(prefix)) return res.writeHead(404).end();
            const path = resolve(root, decodeURIComponent(urlPath.slice(prefix.length)) || 'index.html');
            if (!path.startsWith(root + sep)) return res.writeHead(404).end();
            const {size} = await stat(path);
            const type = contentTypes[extname(path)] ?? 'application/octet-stream';
            const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
            const start = range ? Number(range[1]) : 0;
            const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
            if (range && (start > end || start >= size)) {
                return res.writeHead(416, {'Content-Range': 'bytes */' + size}).end();
            }
            const headers = {'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1};
            if (range) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
            res.writeHead(range ? 206 : 200, headers);
            if (req.method === 'HEAD' || !size) return res.end();
            const stream = createReadStream(path, {start, end});
            stream.on('error', () => res.destroy());
            res.on('close', () => stream.destroy());
            stream.pipe(res);
        } catch {
            res.writeHead(404).end();
        }
    });

    await new Promise((ready, fail) => {
        server.once('error', fail);
        server.listen(port, '127.0.0.1', ready);
    });
    return {url: 'http://127.0.0.1:' + server.address().port + prefix,
        close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done()))};
}
