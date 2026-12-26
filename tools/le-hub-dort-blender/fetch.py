import json,os,subprocess,sys,concurrent.futures as cf
def get(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): subprocess.run(['curl','-sf','--retry','4','-o',p,u],check=True)
def j(u): return json.loads(subprocess.check_output(['curl','-sf','--retry','4',u]))
M='''bench_vice_01 metal_toolbox vintage_spacecraft_instrument hanging_industrial_lamp modular_industrial_pipes_01 wooden_stool_01 worn_metal_rack old_military_crate metal_jerrycan_green oil_tin cardboard_box_01 power_box_01 fern_02 weed_plant_02 shrub_04 periwinkle_plant shrub_sorrel_01 can_rusted adjustable_wrench pocket_watch vintage_flashlight circuit_board pliers screwdriver measuring_tape_01 small_oil_can_01 retro_multimeter vintage_lighter combination_wrench lightbulb_01 hand_plane_no4 portable_cassette_player rusted_hacksaw wooden_hammer_01 modified_thermos old_gas_mask industrial_storage_cart medical_tape binder_notebook'''.split()
T='blue_plaster_weathered worn_plaster_wall cracked_concrete_wall painted_plaster_wall worn_tile_floor concrete_debris concrete_floor_damaged_01 green_metal_rust rust_coarse_01 wood_table_worn weathered_planks worn_mossy_plasterwall'.split()
jobs=[]
for m in M:
    f=j(f'https://api.polyhaven.com/files/{m}'); g=f['gltf']['1k']['gltf']
    jobs.append((g['url'],f'ph/m/{m}/{m}.gltf'))
    for k,v in g['include'].items(): jobs.append((v['url'],f'ph/m/{m}/{k}'))
for t in T:
    f=j(f'https://api.polyhaven.com/files/{t}')
    for k in ('Diffuse','nor_gl','Rough','Displacement'):
        if k in f: jobs.append((f[k]['2k']['jpg']['url'],f'ph/t/{t}/{k}.jpg'))
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda a:get(*a),jobs))
