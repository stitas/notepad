import { useEffect, useMemo, useState } from "react"

type LineNumberGutterProps = {
    lineCount: number
}

export default function LineNumberGutter({ lineCount }: LineNumberGutterProps) {
    const lineNumbers = useMemo(() => Array.from({ length: lineCount }, (_, i) => i + 1), [lineCount]);

    return (
        <ol className="m-0 px-2 mr-0.5 font-inherit-mono border-r border-gray-300 text-right select-none">
            { lineNumbers.map((num) => (
                <li key={num}>{num}</li>
            ))}
        </ol>
    )
}