import json,os,subprocess,concurrent.futures as cf
def get(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): subprocess.run(['curl','-sf','--retry','4','-o',p,u],check=True)
j=lambda u: json.loads(subprocess.check_output(['curl','-sf','--retry','4',u]))
M='crowbar_01 modular_electric_cables metal_office_desk SchoolChair_01 wooden_crate_01 wooden_crate_02 Barrel_01 steel_frame_shelves_01 steel_frame_shelves_03 portable_generator old_drill_press caged_hanging_light industrial_caged_sconce utility_box_01 utility_box_02 wooden_ladder tool_cart old_tyre plastic_crate_01 wooden_barrels_01 painted_wooden_cabinet Television_01 vintage_radio_transceiver metal_trash_can old_military_compressor wooden_bookshelf_worn wooden_table_02 painted_wooden_chair_01 korean_fire_extinguisher_01 bolt_cutters_01 mounted_fluorescent_lights hand_truck rusted_wheel_rim_01'.split()
jobs=[]
for m in M:
    g=j(f'https://api.polyhaven.com/files/{m}')['gltf']['1k']['gltf']; jobs.append((g['url'],f'ph/m/{m}/{m}.gltf'))
    for k,v in g['include'].items(): jobs.append((v['url'],f'ph/m/{m}/{k}'))
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda a:get(*a),jobs))
