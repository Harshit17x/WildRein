"""Loaded by Blender in an isolated factory scene. Preserve the bind pose and every action."""
from pathlib import Path
import bpy
folder=Path(__file__).resolve().parents[2]/'assets-src'/'mustang'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.import_scene.gltf(filepath=str(folder/'Sienna.glb'),bone_heuristic='BLENDER',import_pack_images=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
rig=next(o for o in scene.objects if o.type=='ARMATURE')
rig.show_in_front=False
rig.data.display_type='STICK'
rig.data.pose_position='POSE'
if rig.animation_data:
    for track in rig.animation_data.nla_tracks:track.mute=True
    rig.animation_data.action=None
for b in rig.pose.bones:b.matrix_basis.identity()
for a in bpy.data.actions:a.use_fake_user=True
for obj in scene.objects:
    if obj.type=='MESH':
        for poly in obj.data.polygons:poly.use_smooth=True
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
scene.frame_start=1
scene.frame_end=72
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_location=(0,.2,1.02)
            v.region_3d.view_distance=3.75
            v.shading.color_type='VERTEX'
            v.overlay.show_overlays=False
assert len(rig.data.bones)>=52 and len(bpy.data.actions)>=12
print('Armature',len(rig.data.bones),'bones',len(bpy.data.actions),'actions')
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'hero.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(folder/'hero.blend'))
print('Reopened',len(bpy.data.actions),'actions',len(bpy.data.armatures),'armature')
assert len(bpy.data.actions)>=12 and len(bpy.data.armatures)==1
