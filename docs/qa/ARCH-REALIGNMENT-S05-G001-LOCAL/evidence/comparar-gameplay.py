# @author: ArielByx
# Fecha: 29/11/2026
# Descripcion del archivo: Compara las fases y valida la cobertura del diagnóstico histórico de rendimiento.
from pathlib import Path
import json
import sys

reference_path = Path(sys.argv[1])
reference = json.loads(reference_path.read_text(encoding='utf-8'))
phases = reference['gameplayBenchmark']['phases']
columns = ('raf', 'gpuRender', 'compositionCpu')
report = []

for source in sorted(Path(__file__).parent.glob('gameplay-*/gameplay.json')):
    current = json.loads(source.read_text(encoding='utf-8'))
    timing = current['gameplayBenchmark']
    backend = json.loads(source.with_name('backend.json').read_text(encoding='utf-8'))
    assert any('Intel(R) UHD Graphics 605' in (backend.get(key) or '')
               for key in ('unmaskedRenderer', 'graphicsProcessRenderer'))
    assert timing['status'] == 'COMPLETE'
    assert timing['gpuCoverage'] == reference['gameplayBenchmark']['gpuCoverage']
    assert current['gpuTimer']['dropped'] == current['gpuTimer']['disjoint'] == current['gpuTimer']['pending'] == 0
    assert current['lightmaps']['registry']['valid']
    assert current['lightmaps']['adapter']['boundMeshes'] == 6
    assert current['indirect']['registry']['valid']
    assert current['indirect']['registry']['probes'] == 600
    assert current['indirect']['registry']['usableProbes'] == 572
    assert current['environment']['adapter']['capturesValid']
    assert current['environment']['adapter']['residentCaptures'] == 2
    assert current['environment']['adapter']['visibilityValid']
    assert all(item['fullUpdates'] == 0 for item in timing['phases'])
    assert [item['phase'] for item in timing['phases']] == [item['phase'] for item in phases]
    report.append({
        'source': source.parent.name, 'backend': backend, 'coverage': timing['gpuCoverage'],
        'comparisons': [
            {'phase': measured['phase'], 'fullUpdates': measured['fullUpdates'], **{
                key: {metric: {'measured': measured[key][metric], 'reference': previous[key][metric]}
                      for metric in ('p50', 'p95')} for key in columns
            }} for measured, previous in zip(timing['phases'], phases)
        ],
    })

print(json.dumps(report, indent=2, ensure_ascii=False))
