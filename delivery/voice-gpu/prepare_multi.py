"""Make a separate batch-capable copy of the pinned single-row ONNX talker."""
import hashlib
from pathlib import Path
from onnx import ModelProto

root = Path(__file__).resolve().parent
base = root / 'cpu_int4/talker_cache.onnx'
with base.open('rb') as f:
    digest = hashlib.file_digest(f, 'sha256').hexdigest()
if digest != 'fa3de5daa36a7a1b9859b02f1536fda37d3f2479caba23930ec754d3009ef5bc':
    raise RuntimeError('Unexpected talker revision. Do not rewrite an unknown graph.')
model = ModelProto()
model.ParseFromString(base.read_bytes())
graph = model.graph
# This export freezes the leading dimension in the attention mask, grouped
# KV expansion and reshape sizes. Reuse Shape(inputs_embeds)[0] instead.
count = 0
for node in graph.node:
    if node.op_type == 'Concat' and node.input[0] == 'val_199':
        node.input[0] = 'val_0'
        count += 1
if count != 116:
    raise RuntimeError('Unexpected shape expressions')
for value in list(graph.input)[3:] + list(graph.output):
    value.type.tensor_type.shape.dim[0].dim_param = 'batch'
del graph.value_info[:]
(root/'talker_multi.onnx').write_bytes(model.SerializeToString())
