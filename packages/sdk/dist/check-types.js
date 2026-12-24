export function compareKitVersions(a, b) {
    const parse = (version) => {
        const [core = "", pre = ""] = version.split("-", 2);
        const numbers = core.split(".").map((part) => Number.parseInt(part, 10) || 0);
        const preParts = pre ? pre.split(".") : [];
        return { numbers, preParts };
    };
    const left = parse(a);
    const right = parse(b);
    for (let i = 0; i < 3; i += 1) {
        const diff = (left.numbers[i] ?? 0) - (right.numbers[i] ?? 0);
        if (diff !== 0)
            return diff;
    }
    if (left.preParts.length === 0 && right.preParts.length === 0)
        return 0;
    if (left.preParts.length === 0)
        return 1;
    if (right.preParts.length === 0)
        return -1;
    for (let i = 0; i < Math.max(left.preParts.length, right.preParts.length); i += 1) {
        const x = left.preParts[i];
        const y = right.preParts[i];
        if (x === undefined)
            return -1;
        if (y === undefined)
            return 1;
        const nx = Number(x);
        const ny = Number(y);
        const diff = Number.isNaN(nx) || Number.isNaN(ny) ? x.localeCompare(y) : nx - ny;
        if (diff !== 0)
            return diff;
    }
    return 0;
}
