const isCompileTarget = (
  value: string | undefined
): value is Bun.Build.CompileTarget => value?.startsWith('bun-') ?? false

const target = process.env.BUN_COMPILE_TARGET

await Bun.build({
  entrypoints: ['./src/main.ts'],
  compile: {
    ...(isCompileTarget(target) && { target }),
    outfile: './dist/server',
  },
  minify: true,
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
})
