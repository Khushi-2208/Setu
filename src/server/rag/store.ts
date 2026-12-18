// import fs from "node:fs/promises";
// import path from "node:path";
// import type { TransportMode } from "@/types/setu";
// import type { ChangelogEntry, StoredChunk, StoredDocument } from "./types";

// export interface SearchHit {
//     document: StoredDocument;
//     chunk: StoredChunk;
//     score: number;
// }

// /** The only contract Track 3 has to implement to move this to Supabase/pgvector. */
// export interface RuleStore {
//     getDocument(id: string): Promise<StoredDocument | undefined>;
//     listDocuments(): Promise<StoredDocument[]>;
//     saveDocument(doc: StoredDocument, change?: ChangelogEntry): Promise<void>;
//     deleteDocument(id: string): Promise<void>;
//     listChanges(): Promise<ChangelogEntry[]>;
//     search(vector: number[], embedderId: string, mode: TransportMode | undefined, limit: number): Promise<SearchHit[]>;
// }

// interface StoreData {
//     documents: StoredDocument[];
//     changelog: ChangelogEntry[];
// }

// export function cosine(a: number[], b: number[]): number {
//     let dot = 0;
//     let na = 0;
//     let nb = 0;
//     for (let i = 0; i < a.length; i++) {
//         dot += a[i] * b[i];
//         na += a[i] * a[i];
//         nb += b[i] * b[i];
//     }
//     return na && nb ? dot / Math.sqrt(na * nb) : 0;
// }

// /**
//  * Mock storage: in memory, optionally saved to a JSON file so `ingest` and `next dev` share it.
//  * Not for serverless hosting (read-only disk) or concurrent writers.
//  */
// export class LocalRuleStore implements RuleStore {
//     private memory: StoreData = { documents: [], changelog: [] };

//     constructor(private filePath?: string) { }

//     private async load(): Promise<StoreData> {
//         if (!this.filePath) return this.memory;
//         try {
//             return JSON.parse(await fs.readFile(this.filePath, "utf-8")) as StoreData;
//         } catch (err) {
//             if ((err as NodeJS.ErrnoException).code === "ENOENT") return { documents: [], changelog: [] };
//             throw err;
//         }
//     }

//     private async persist(data: StoreData): Promise<void> {
//         this.memory = data;
//         if (!this.filePath) return;
//         await fs.mkdir(path.dirname(this.filePath), { recursive: true });
//         await fs.writeFile(`${this.filePath}.tmp`, JSON.stringify(data));
//         await fs.rename(`${this.filePath}.tmp`, this.filePath);
//     }

//     async getDocument(id: string) {
//         return (await this.load()).documents.find((d) => d.id === id);
//     }

//     async listDocuments() {
//         return (await this.load()).documents;
//     }

//     async saveDocument(doc: StoredDocument, change?: ChangelogEntry) {
//         const data = await this.load();
//         data.documents = [...data.documents.filter((d) => d.id !== doc.id), doc];
//         if (change) data.changelog.push(change);
//         await this.persist(data);
//     }

//     async deleteDocument(id: string) {
//         const data = await this.load();
//         data.documents = data.documents.filter((d) => d.id !== id);
//         await this.persist(data);
//     }

//     async listChanges() {
//         return (await this.load()).changelog;
//     }

//     async search(vector: number[], embedderId: string, mode: TransportMode | undefined, limit: number) {
//         return (await this.load()).documents
//             .filter((d) => d.embedder_id === embedderId && (!mode || d.transport_mode === mode))
//             .flatMap((document) =>
//                 document.chunks.map((chunk) => ({ document, chunk, score: cosine(vector, chunk.embedding) }))
//             )
//             .sort((a, b) => b.score - a.score)
//             .slice(0, limit);
//     }
// }

// export function createStore(): RuleStore {
//     return new LocalRuleStore(path.join(process.cwd(), "data", ".rag-store.json"));
// }



import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { QdrantClient } from "@qdrant/js-client-rest";

import type { TransportMode } from "@/types/setu";
import type {
    ChangelogEntry,
    StoredChunk,
    StoredDocument,
} from "./types";

export interface SearchHit {
    document: StoredDocument;
    chunk: StoredChunk;
    score: number;
}

export interface RuleStore {
    getDocument(id: string): Promise<StoredDocument | undefined>;
    listDocuments(): Promise<StoredDocument[]>;
    saveDocument(doc: StoredDocument, change?: ChangelogEntry): Promise<void>;
    deleteDocument(id: string): Promise<void>;
    listChanges(): Promise<ChangelogEntry[]>;
    search(
        vector: number[],
        embedderId: string,
        mode: TransportMode | undefined,
        limit: number
    ): Promise<SearchHit[]>;
}

interface StoreData {
    changelog: ChangelogEntry[];
}

interface ChunkPayload {
    document_id: string;
    source_name: string;
    url: string;
    transport_mode: TransportMode;
    effective_date: string;
    last_verified: string;
    hash: string;
    embedder_id: string;
    version: number;
    chunk_index: number;
    section: string;
    text: string;
    token_count: number;
}

const COLLECTION = process.env.QDRANT_COLLECTION || "setu_rules";
const VECTOR_SIZE = 768;

/**
 * Converts Qdrant's possible vector formats into a single dense vector.
 * This collection uses one 768-dimensional dense vector per point.
 */
function toDenseVector(vector: unknown): number[] {
    if (!Array.isArray(vector)) {
        return [];
    }

    if (vector.every((value) => typeof value === "number")) {
        return vector as number[];
    }

    const firstVector = vector[0];

    if (
        Array.isArray(firstVector) &&
        firstVector.every((value) => typeof value === "number")
    ) {
        return firstVector as number[];
    }

    return [];
}

export function cosine(a: number[], b: number[]): number {
    let dot = 0;
    let na = 0;
    let nb = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }

    return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

function createPointId(documentId: string, chunkIndex: number): string {
    const hash = createHash("sha256")
        .update(`${documentId}:${chunkIndex}`)
        .digest("hex")
        .slice(0, 32)
        .split("");

    hash[12] = "5";
    hash[16] = ((parseInt(hash[16], 16) & 0x3) | 0x8).toString(16);

    const hex = hash.join("");

    return [
        hex.slice(0, 8),
        hex.slice(8, 12),
        hex.slice(12, 16),
        hex.slice(16, 20),
        hex.slice(20, 32),
    ].join("-");
}

export class QdrantRuleStore implements RuleStore {
    private client: QdrantClient;
    private changelogPath: string;

    constructor() {
        const url = process.env.QDRANT_URL;
        const apiKey = process.env.QDRANT_API_KEY;

        if (!url || !apiKey) {
            throw new Error("QDRANT_URL or QDRANT_API_KEY is missing");
        }

        this.client = new QdrantClient({
            url,
            apiKey,
        });

        this.changelogPath = path.join(
            process.cwd(),
            "data",
            ".rag-changelog.json"
        );
    }

    private async loadChanges(): Promise<StoreData> {
        try {
            return JSON.parse(
                await fs.readFile(this.changelogPath, "utf-8")
            ) as StoreData;
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === "ENOENT") {
                return { changelog: [] };
            }

            throw err;
        }
    }

    private async persistChanges(data: StoreData): Promise<void> {
        await fs.mkdir(path.dirname(this.changelogPath), {
            recursive: true,
        });

        await fs.writeFile(
            `${this.changelogPath}.tmp`,
            JSON.stringify(data, null, 2)
        );

        await fs.rename(
            `${this.changelogPath}.tmp`,
            this.changelogPath
        );
    }

    private async getPoints(documentId?: string) {
        const points: Awaited<
            ReturnType<typeof this.client.scroll>
        >["points"] = [];

        let offset: string | number | Record<string, unknown> | undefined;

        while (true) {
            const result = await this.client.scroll(COLLECTION, {
                limit: 100,
                offset,
                with_payload: true,
                with_vector: true,
                ...(documentId
                    ? {
                        filter: {
                            must: [
                                {
                                    key: "document_id",
                                    match: { value: documentId },
                                },
                            ],
                        },
                    }
                    : {}),
            });

            points.push(...result.points);

            if (result.next_page_offset == null) {
                break;
            }

            offset = result.next_page_offset;
        }

        return points;
    }

    private pointToDocument(
        points: Awaited<ReturnType<typeof this.client.scroll>>["points"]
    ): StoredDocument | undefined {
        if (points.length === 0) {
            return undefined;
        }

        const payload = points[0].payload as unknown as ChunkPayload;

        const chunks: StoredChunk[] = points.map((point) => {
            const p = point.payload as unknown as ChunkPayload;

            return {
                chunk_index: p.chunk_index,
                section: p.section,
                text: p.text,
                token_count: p.token_count,
                embedding: toDenseVector(point.vector),
            };
        });

        chunks.sort((a, b) => a.chunk_index - b.chunk_index);

        return {
            id: payload.document_id,
            source_name: payload.source_name,
            url: payload.url,
            transport_mode: payload.transport_mode,
            effective_date: payload.effective_date,
            last_verified: payload.last_verified,
            hash: payload.hash,
            embedder_id: payload.embedder_id,
            version: payload.version,
            chunks,
        };
    }

    async getDocument(id: string): Promise<StoredDocument | undefined> {
        const points = await this.getPoints(id);
        return this.pointToDocument(points);
    }

    async listDocuments(): Promise<StoredDocument[]> {
        const points = await this.getPoints();

        const grouped = new Map<string, typeof points>();

        for (const point of points) {
            const payload = point.payload as unknown as ChunkPayload;

            const existing = grouped.get(payload.document_id) ?? [];
            existing.push(point);

            grouped.set(payload.document_id, existing);
        }

        return Array.from(grouped.values())
            .map((group) => this.pointToDocument(group))
            .filter((doc): doc is StoredDocument => doc !== undefined);
    }

    async saveDocument(
        doc: StoredDocument,
        change?: ChangelogEntry
    ): Promise<void> {
        if (doc.chunks.some((chunk) => chunk.embedding.length !== VECTOR_SIZE)) {
            throw new Error(
                `Invalid vector dimension. Expected ${VECTOR_SIZE}. Use Gemini embedding model with 768 dimensions.`
            );
        }

        await this.deleteDocument(doc.id);

        const points = doc.chunks.map((chunk) => ({
            id: createPointId(doc.id, chunk.chunk_index),
            vector: chunk.embedding,
            payload: {
                document_id: doc.id,
                source_name: doc.source_name,
                url: doc.url,
                transport_mode: doc.transport_mode,
                effective_date: doc.effective_date,
                last_verified: doc.last_verified,
                hash: doc.hash,
                embedder_id: doc.embedder_id,
                version: doc.version,
                chunk_index: chunk.chunk_index,
                section: chunk.section,
                text: chunk.text,
                token_count: chunk.token_count,
            } satisfies ChunkPayload,
        }));

        for (let i = 0; i < points.length; i += 100) {
            await this.client.upsert(COLLECTION, {
                points: points.slice(i, i + 100),
                wait: true,
            });
        }

        if (change) {
            const data = await this.loadChanges();
            data.changelog.push(change);
            await this.persistChanges(data);
        }
    }

    async deleteDocument(id: string): Promise<void> {
        await this.client.delete(COLLECTION, {
            filter: {
                must: [
                    {
                        key: "document_id",
                        match: { value: id },
                    },
                ],
            },
            wait: true,
        });
    }

    async listChanges(): Promise<ChangelogEntry[]> {
        return (await this.loadChanges()).changelog;
    }

    async search(
        vector: number[],
        embedderId: string,
        mode: TransportMode | undefined,
        limit: number
    ): Promise<SearchHit[]> {
        if (vector.length !== VECTOR_SIZE) {
            throw new Error(
                `Invalid query vector dimension: expected ${VECTOR_SIZE}, got ${vector.length}`
            );
        }

        const result = await this.client.query(COLLECTION, {
            query: vector,
            limit,
            with_payload: true,
            with_vector: true,
            filter: {
                must: [
                    {
                        key: "embedder_id",
                        match: { value: embedderId },
                    },
                    ...(mode
                        ? [
                            {
                                key: "transport_mode",
                                match: { value: mode },
                            },
                        ]
                        : []),
                ],
            },
        });

        return result.points.map((point) => {
            const payload = point.payload as unknown as ChunkPayload;

            const chunk: StoredChunk = {
                chunk_index: payload.chunk_index,
                section: payload.section,
                text: payload.text,
                token_count: payload.token_count,
                embedding: toDenseVector(point.vector),
            };

            const document: StoredDocument = {
                id: payload.document_id,
                source_name: payload.source_name,
                url: payload.url,
                transport_mode: payload.transport_mode,
                effective_date: payload.effective_date,
                last_verified: payload.last_verified,
                hash: payload.hash,
                embedder_id: payload.embedder_id,
                version: payload.version,
                chunks: [chunk],
            };

            return {
                document,
                chunk,
                score: point.score,
            };
        });
    }
}

export function createStore(): RuleStore {
    return new QdrantRuleStore();
}
