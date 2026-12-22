import bpy, os

def convert(out, base, anims):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=base)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    if not arm.animation_data:
        arm.animation_data_create()
    arm.animation_data.action = None
    for name, path in anims:
        objs_b = set(bpy.data.objects)
        acts_b = set(bpy.data.actions)
        bpy.ops.import_scene.fbx(filepath=path)
        new_acts = [a for a in bpy.data.actions if a not in acts_b]
        if new_acts:
            act = max(new_acts, key=lambda a: a.frame_range[1] - a.frame_range[0])
            act.name = name
            act.use_fake_user = True
            tr = arm.animation_data.nla_tracks.new()
            tr.name = name
            tr.strips.new(name, int(act.frame_range[0]), act)
        for o in list(bpy.data.objects):
            if o not in objs_b:
                bpy.data.objects.remove(o, do_unlink=True)
    for img in bpy.data.images:
        w, h = img.size
        if w > 0 and h > 0 and max(w, h) > 1024:
            s = 1024.0 / max(w, h)
            img.scale(int(w * s), int(h * s))
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_nla_strips=True,
        export_skins=True,
        export_morph=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print("OK:", out, os.path.getsize(out))

convert("assets/arqueira/erika_archer.glb", "assets/arqueira/Erika Archer.fbx", [
    ("idle", "assets/arqueira/Standing Idle 01.fbx"),
    ("run", "assets/arqueira/Running.fbx"),
    ("draw", "assets/arqueira/Standing Draw Arrow.fbx"),
    ("recoil", "assets/arqueira/Standing Aim Recoil.fbx"),
    ("hit", "assets/arqueira/Standing React Small From Front 02.fbx"),
    ("death", "assets/arqueira/Standing Death Left 02.fbx"),
])

convert("assets/guerreira/maria_guerreira.glb", "assets/guerreira/Maria J J Ong.fbx", [
    ("idle", "assets/guerreira/Great Sword Idle.fbx"),
    ("run", "assets/guerreira/Great Sword Run.fbx"),
    ("slash", "assets/guerreira/Great Sword Slash.fbx"),
    ("hit", "assets/arqueira/Standing React Small From Front 02.fbx"),
    ("death", "assets/arqueira/Standing Death Left 02.fbx"),
])
