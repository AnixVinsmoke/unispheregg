const fs = require("node:fs");
const path = require("node:path");

const CHUNK_SIZE = 256 * 1024;

function storeUpload(db, key, filePath) {
    storeUploadBuffer(db, key, fs.readFileSync(filePath));
}

function storeUploadBuffer(db, key, data) {
    const write = () => {
        db.prepare("INSERT INTO upload_objects (path, size) VALUES (?, ?)").run(key, data.length);
        // Group small chunks in each statement to minimize remote round trips.
        for (let offset = 0, part = 0; offset < data.length;) {
            const values = [];
            const args = [];
            for (let count = 0; count < 4 && offset < data.length; count++) {
                values.push("(?, ?, ?)");
                args.push(key, part++, data.subarray(offset, offset + CHUNK_SIZE));
                offset += CHUNK_SIZE;
            }
            db.prepare("INSERT INTO upload_chunks (path, part, data) VALUES " + values.join(", ")).run(...args);
        }
    };
    if (db.inTransaction) write();
    else db.transaction(write).immediate();
}

function createMediaStorage(db, root, remote) {
    const keyFor = filePath => path.relative(root, filePath).split(path.sep).join("/");
    return {
        persist(file) {
            if (remote && file) storeUpload(db, keyFor(file.path), file.path);
        },
        remove(filePath) {
            if (remote) db.prepare("DELETE FROM upload_objects WHERE path = ?").run(keyFor(filePath));
        },
        resolve(folder, filename) {
            const filePath = path.join(root, folder, filename);
            if (!remote) return fs.existsSync(filePath) ? filePath : null;
            const key = folder + "/" + filename;
            const object = db.prepare("SELECT size FROM upload_objects WHERE path = ?").get(key);
            if (!object) return null;
            if (fs.existsSync(filePath) && fs.statSync(filePath).size === object.size) return filePath;
            const parts = db.prepare("SELECT data FROM upload_chunks WHERE path = ? ORDER BY part").all(key);
            const data = Buffer.concat(parts.map(part => Buffer.from(part.data)));
            if (data.length !== object.size) throw new Error("Incomplete stored upload");
            fs.writeFileSync(filePath, data);
            return filePath;
        }
    };
}

module.exports = { createMediaStorage, storeUpload, storeUploadBuffer };
