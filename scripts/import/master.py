# Offline only. Blender's native API reads the evaluated master, including its
# nested linked collections. No authored .blend or .glb file is ever changed.
import bpy
import json
import math
import os
import sys
import numpy as np

folder = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "qa/export"
os.makedirs(folder,exist_ok=True)
images = {}
materials = []
lookup = {}
cache = {}
meshes = []
objects = []

def material(m):
    if m in lookup:
        return lookup[m]
    name = m.name if m else ""
    color = list(m.diffuse_color) if m else [0.58,0.55,0.48,1.0]
    light = 0
    image = None
    if m and m.node_tree:
        nodes = m.node_tree.nodes
        bs = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'),None)
        if bs:
            inp = bs.inputs
            if not inp["Base Color"].is_linked:
                color[:3] = inp["Base Color"].default_value[:3]
            light = inp["Emission Strength"].default_value
            if light > .01 and max(inp["Emission Color"].default_value[:3]) > 0:
                color[:3] = inp["Emission Color"].default_value[:3]
            if inp["Transmission Weight"].default_value > .35:
                color[3] = min(color[3],.42)
        src = next((n for n in nodes if n.type == 'EMISSION'),None)
        if src:
            light = src.inputs["Strength"].default_value
            color[0:3] = src.inputs["Color"].default_value[:3]
        tex = next((n for n in nodes if n.type == 'TEX_IMAGE' and n.image and n.image.packed_file),None)
        if tex:
            if tex.image not in images:
                ident = len(images)
                images[tex.image] = ident
                with open(os.path.join(folder, "i%d" % ident), "wb") as out:
                    out.write(tex.image.packed_file.data)
            image = images[tex.image]
    ident = len(materials)
    materials.append([name,color,light,image])
    lookup[m] = ident
    return ident

def arr(values,name,n,fmt):
    out=np.empty(len(values)*n,dtype=fmt)
    values.foreach_get(name,out)
    return out.reshape((-1,n))

def store(ob,stream,mats):
    key = ob.data.as_pointer()
    if key in cache:
        return cache[key]
    temp = ob.type != "MESH"
    mesh = ob.to_mesh() if temp else ob.data
    mesh.calc_loop_triangles()
    triangles = mesh.loop_triangles
    pos = arr(mesh.vertices, "co", 3, np.float32)
    idx = arr(triangles,"vertices",3,np.int32)
    mslot = arr(triangles,"material_index",1,np.int32)
    uv = None
    if mesh.uv_layers.active and any(materials[k][3] != None for k in mats):
        uvdata = arr(mesh.uv_layers.active.uv,"vector",2,np.float32)
        uv = uvdata[arr(triangles,"loops",3,np.int32)]
    if temp:
        ob.to_mesh_clear()
    cache[key] = len(meshes)
    meshes.append([stream.tell(),len(pos),len(idx),uv is not None])
    for data in (pos,idx,mslot,uv):
        if data is not None:
            data.tofile(stream)
    return cache[key]

with open(os.path.join(folder, "mesh.dat"),"wb") as stream:
    deps=bpy.context.evaluated_depsgraph_get()
    for record in deps.object_instances:
        ob=record.object
        if ob.type not in {'MESH','CURVE','FONT','SURFACE'} or ob.hide_render:
            continue
        library=ob.original.library
        source=library.name.split("/")[-1].removesuffix(".blend") if library else "master"
        mats=[material(slot.material) for slot in ob.material_slots] or [material(None)]
        i=store(ob,stream,mats)
        if not meshes[i][2]:
            continue
        matrix=np.array(record.matrix_world)
        bounds=np.array(ob.bound_box) @ matrix[:3,:3].T + matrix[:3,3]
        objects.append(dict(src=source,name=ob.name,
            collection=next((c.name for c in ob.original.users_collection),""),
            geometry=i,matrix=matrix[:3,:].flatten().tolist(),mats=mats,
            min=bounds.min(axis=0).tolist(),max=bounds.max(axis=0).tolist()))
with open(os.path.join(folder,"scene.json"),"w") as out:
    json.dump(dict(materials=materials,objects=objects,meshes=meshes),out,ensure_ascii=False)
print("Read",len(objects),"visible instances,",len(meshes),"mesh buffers,",len(materials),"materials,",len(images),"images")
