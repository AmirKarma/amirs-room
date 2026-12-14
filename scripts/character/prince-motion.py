"""Bake contact-led, hand-authored key poses into the Prince's glTF rig."""
import math
from dataclasses import dataclass, replace, fields

from mathutils import Euler, Matrix, Vector

V = Vector
FPS = 24
GROUND = .162
CAN_HOME = (-.27,-.45,.034)
BELL_ON_ROSE = (.16,-.69,.019)
BELL_ASIDE = (.44,-.68,.019)


@dataclass(frozen=True)
class Pose:
    pelvis: tuple = (0,.018,.812)
    shoes: tuple = ((-.111,.009,GROUND),(.118,-.048,GROUND))
    foot_angles: tuple = (0,.02)
    boot_roll: tuple = ((0,0),(0,0))
    poles: tuple = ((-.09,-1,.05),(.12,-1,.05))
    hands: tuple = ((-.207,-.047,.909),(.211,-.100,.918))
    arm_poles: tuple = ((-.82,.13,-.51),(.77,.15,-.52))
    wrists: tuple = ((.0,-.11,-.94),(.0,-.13,-.94))
    torso: tuple = (.04,0,0)
    gaze: tuple = (.06,0,-.16)
    can: tuple = CAN_HOME
    tilt: float = 0
    bell: tuple = BELL_ON_ROSE


STAND=Pose()
SIT=replace(STAND,pelvis=(0,.061,.174),shoes=((.079,-.26,.101),(-.082,-.414,.102)),foot_angles=(1.34,-1.23),boot_roll=((-1.02,.58),(-.96,-.54)),
            poles=((-1,-.38,.49),(1,-.45,.52)),hands=((- .214,-.262,.299),(.241,-.321,.306)),
            torso=(.15,.016,-.025),gaze=(.245,-.03,-.20),wrists=((.24,-.42,-.8),(-.28,-.35,-.84)))
SUNSET=replace(STAND,pelvis=(0,.019,.224),shoes=((- .113,-.40,GROUND),(.114,-.363,GROUND)),
               poles=((- .20,-.44,1),(.2,-.44,1)),hands=((- .100,-.374,.402),(.094,-.364,.406)),
               arm_poles=((- .65,-.10,.04),(.58,-.15,.03)),torso=(.14,.005,-.05),gaze=(-.29,.04,-.35),
               wrists=((.30,-.46,-.72),(-.29,-.45,-.72)))
STEP=replace(STAND,pelvis=(0,-.057,.782),shoes=((-.119,-.013,GROUND),(.135,-.261,GROUND)),
             hands=((- .237,-.149,.881),(.252,-.211,.904)),torso=(.17,-.017,-.02),gaze=(.10,.01,-.16))
CROUCH=replace(STEP,pelvis=(0,-.023,.479),torso=(.44,.015,.04),gaze=(.02,0,-.18),
                shoes=SIT.shoes,foot_angles=(.53,-.42),poles=SIT.poles,hands=((- .182,-.22,.433),(.225,-.267,.448)),
                wrists=((.41,-.49,-.59),(-.58,-.35,-.61)))
SUN_CROUCH=replace(CROUCH,shoes=SUNSET.shoes,foot_angles=(0,.04),poles=SUNSET.poles,hands=((- .161,-.24,.428),(.161,-.29,.47)),torso=(.39,0,-.03))


def bell_pose(bell, height, forward, right):
    x,y,z=bell
    return replace(STEP,pelvis=(right,forward,height),torso=(.47,.015,-.10),gaze=(.28,.01,-.13),
                   hands=((x-.103,y+.054,z+.25),(x+.012,y+.038,z+.565)),
                   wrists=((.47,-.91,-.14),(.11,-1,-.2)),bell=bell)


BELL_GRIP = bell_pose(BELL_ON_ROSE,.754,-.207,.034)
BELL_LIFT = bell_pose((.16,-.69,.49),.801,-.188,.010)
BELL_CARRY = bell_pose((.44,-.68,.49),.794,-.184,.18)
BELL_PARK = bell_pose(BELL_ASIDE,.714,-.203,.19)
PICK_CAN=replace(STEP,pelvis=(-.071,-.034,.655),bell=BELL_ASIDE,torso=(.64,.06,.10),gaze=(.31,.06,.07),
                 hands=((- .244,-.423,.244),(.097,-.31,.620)),wrists=((.02,-.48,-.9),(-.13,-.42,-.84)))
HOLD_CAN=replace(STEP,pelvis=(-.032,-.119,.776),bell=BELL_ASIDE,torso=(.21,.008,-.03),gaze=(.18,.01,-.14),
                 can=(-.13,-.48,.665),hands=((- .121,-.444,.853),(.083,-.478,.715)),wrists=((.13,-.41,-.87),(-.64,-.31,-.42)))
WATER=replace(HOLD_CAN,pelvis=(-.026,-.148,.756),torso=(.29,.012,-.09),gaze=(.32,0,-.14),
              can=(-.086,-.56,.677),tilt=.66,hands=((- .058,-.484,.845),(.074,-.56,.717)),
              wrists=((.24,-.25,-.91),(-.81,-.12,-.41)))

# Lift and lower use coordinated support changes rather than an in-place blend of the endpoints.
ACTIONS = {
 'Beside the rose':[(0,STAND),(.65,replace(STAND,gaze=(.17,0,-.16))), (2.24,CROUCH),(3.52,SIT),
                    (5.6,replace(SIT,gaze=(.29,-.014,-.27))), (11.8,SIT),(14.6,CROUCH),(16.8,STAND),(18,STAND)],
 'Watering the rose':[(0,STAND),(1.6,STEP),(2.65,BELL_GRIP),(4.20,BELL_LIFT),(5.15,BELL_CARRY),(6.58,BELL_PARK),
                       (7.95,PICK_CAN),(9.40,HOLD_CAN),(10.95,WATER),(13.85,replace(WATER,gaze=(.392,.03,-.13))),
                       (15.25,HOLD_CAN),(16.8,PICK_CAN),(18.30,BELL_PARK),(19.65,BELL_CARRY),(20.55,BELL_LIFT),
                       (22.1,BELL_GRIP),(23.55,STEP),(25,STAND),(26,STAND)],
 'Watching the sunset':[(0,STAND),(1.7,SUN_CROUCH),(3.65,SUNSET),
                        (6.2,replace(SUNSET,gaze=(-.36,.018,-.43))), (14.9,replace(SUNSET,gaze=(-.29,.014,-.34))),
                        (18.2,SUNSET),(20.5,SUN_CROUCH),(22.8,STAND),(24,STAND)],
}


def ease(t):
    return t*t*(3-2*t)


def mix(a,b,t):
    if isinstance(a,tuple): return tuple(mix(x,y,t) for x,y in zip(a,b))
    return a+(b-a)*t


def at(keys,time):
    for (a,start),(b,end) in zip(keys,keys[1:]):
        if a<=time<=b:
            local=(time-a)/(b-a)
            t=ease(local)
            data={field.name:mix(getattr(start,field.name),getattr(end,field.name),t) for field in fields(Pose)}
            # Keep each boot held against a mark until it is time for that foot to travel.
            if start.shoes!=end.shoes:
                feet=[]
                for index,(before,after) in enumerate(zip(start.shoes,end.shoes)):
                    if before==after: feet.append(before);continue
                    side=.18*index
                    progress=max(0,min(1,(local-side)/.82))
                    x,y,z=mix(before,after,ease(progress))
                    travel=math.hypot(after[0]-before[0],after[1]-before[1])
                    feet.append((x,y,z+math.sin(math.pi*progress)*min(.049,travel*.26)))
                data['shoes']=tuple(feet)
            return Pose(**data)
    return keys[-1][1]


def triangulate(start,end,pole,lengths):
    delta=end-start
    direction=delta.normalized()
    a,b=lengths
    distance=min(a+b-.0004,max(abs(a-b)+.0004,delta.length))
    straight=(a*a-b*b+distance*distance)/(2*distance)
    lateral=pole-direction*pole.dot(direction)
    if lateral.length<.0001: lateral=direction.cross(V((0,0,1)))
    joint=start+direction*straight+lateral.normalized()*math.sqrt(max(0,a*a-straight*straight))
    return joint,start+direction*distance


def euler(angles):
    return Euler(angles,'XYZ').to_matrix().to_4x4()


def build_motion(bpy,rig,parts):
    scene=bpy.context.scene
    scene.render.fps=FPS
    parents={bone.name:bone.parent.name if bone.parent else None for bone in rig.data.bones}
    rest={bone.name:bone.matrix_local.copy() for bone in rig.data.bones}
    length={bone.name:bone.length for bone in rig.data.bones}
    names=[bone.name for bone in rig.data.bones]
    # Foot roll changes the lowest point of a real leather sole. Use the authored mesh as the support envelope.
    soles={side:[v.co-rest[f'Foot.{side}'].translation for obj,_ in parts if obj.name==f'Leather sole.{side}' for v in obj.data.vertices] for side in ('R','L')}
    world={}

    def rest_parent(name):
        parent=parents[name]
        if not parent:return Matrix.Identity(4)
        return world[parent]@rest[parent].inverted()

    def inherited(name):
        return rest_parent(name)@rest[name]

    def posture(name,world_angles,position=None):
        matrix=inherited(name)
        rotate=euler(world_angles)
        pivot=matrix.translation.copy() if position is None else V(position)
        result=rotate@matrix
        result.translation=pivot
        world[name]=result

    def aim(name,base,tip):
        pose=inherited(name)
        start_direction=pose.to_3x3()@V((0,1,0))
        swing=start_direction.rotation_difference((tip-base).normalized()).to_matrix().to_4x4()
        placed=swing@pose
        placed.translation=base
        world[name]=placed

    def held(name,position,angles):
        world[name]=Matrix.Translation(V(position))@euler(angles)@rest[name].to_quaternion().to_matrix().to_4x4()

    for action_name,keys in ACTIONS.items():
        action=bpy.data.actions.new(action_name)
        action.use_fake_user=True
        if not rig.animation_data:rig.animation_data_create()
        rig.animation_data.action=action
        pose_previous={}
        end=round(keys[-1][0]*FPS)
        for frame in range(0,end+1,2):
            t=frame/FPS
            pose=at(keys,t)
            world.clear()
            posture('Root',(0,0,0))
            posture('Pelvis',tuple(value*weight for value,weight in zip(pose.torso,(.28,.30,.36))),pose.pelvis)
            posture('Spine',tuple(value*weight for value,weight in zip(pose.torso,(.46,.36,.38))))
            breathing=math.sin(t*1.72)*.009
            posture('Chest',(pose.torso[0]*.26+breathing,pose.torso[1]*.34,pose.torso[2]*.26))
            posture('Neck',(-pose.torso[0]*.83+pose.gaze[0]*.52,pose.gaze[1]*.49,pose.gaze[2]*.5))
            posture('Head',(pose.gaze[0]*.48,pose.gaze[1]*.51,pose.gaze[2]*.5))
            for i,side in enumerate(('R','L')):
                thigh,shin,foot=(f'{part}.{side}' for part in ('Thigh','Shin','Foot'))
                hip=inherited(thigh).translation
                shoe=V(pose.shoes[i])
                foot_angles=(*pose.boot_roll[i],pose.foot_angles[i])
                orientation=euler(foot_angles).to_3x3()
                shoe.z=max(shoe.z,.011-min((orientation@v).z for v in soles[side]))
                joint, ankle=triangulate(hip,shoe,V(pose.poles[i]),(length[thigh],length[shin]))
                aim(thigh,hip,joint);aim(shin,joint,ankle)
                held(foot,ankle,foot_angles)
                upper,fore,hand=(f'{part}.{side}' for part in ('UpperArm','Forearm','Hand'))
                shoulder=inherited(upper).translation
                elbow,wrist=triangulate(shoulder,V(pose.hands[i]),V(pose.arm_poles[i]),(length[upper],length[fore]))
                aim(upper,shoulder,elbow);aim(fore,elbow,wrist)
                aim(hand,wrist,wrist+V(pose.wrists[i]))
            for i,name in enumerate(('ScarfA','ScarfB','ScarfC','ScarfD','ScarfE')):
                strength=(i+1)/5
                lift=math.sin(t*.92-i*.78)*.075*strength
                sweep=math.sin(t*.64-i*.62)*.088*strength
                posture(name,(lift,.016*strength,sweep))
            held('WaterCan',pose.can,(0,pose.tilt,0))
            held('GlassBell',pose.bell,(0,0,0))
            for name in names:
                bone=rig.pose.bones[name]
                transform=(rest_parent(name)@rest[name]).inverted()@world[name]
                location,rotation,scale=transform.decompose()
                if name in pose_previous:rotation.make_compatible(pose_previous[name])
                pose_previous[name]=rotation.copy()
                bone.rotation_mode='QUATERNION'
                bone.location=location;bone.rotation_quaternion=rotation;bone.scale=(1,1,1)
                bone.keyframe_insert('location',frame=frame,group=name)
                bone.keyframe_insert('rotation_quaternion',frame=frame,group=name)
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for key in curve.keyframe_points:key.interpolation='LINEAR'
        track=rig.animation_data.nla_tracks.new();track.name=action_name
        track.strips.new(action_name,0,action)
        rig.animation_data.action=None
        track.mute=True
    scene.frame_start=0;scene.frame_end=round(max(keys[-1][0] for keys in ACTIONS.values())*FPS)
