// -1111 14ac72b · 以东西配楼连线为横轴。局部坐标仅用于排布参考。
export const SURVEY = {
  "angle": 20.62074962969761,
  "plan": {
    "stone-main": [
      -10,
      -64
    ],
    "stone-west": [
      -392,
      501
    ],
    "stone-east": [
      437,
      501
    ],
    "teach2": [
      31,
      -996
    ],
    "teach1": [
      15,
      1182
    ],
    "library-west": [
      1445,
      -16
    ],
    "computer": [
      1176,
      551
    ],
    "chemistry": [
      -1001,
      523
    ],
    "sports-center": [
      917,
      -518
    ]
  }
};
export const BUILDING_INSTANCES = [
  {
    "id": "neepu-stone-main",
    "spriteKey": "B144_stone_main",
    "name": "石头楼群·主楼",
    "x": 880,
    "y": 704,
    "sortY": 864,
    "colliders": [
      {
        "x": 900,
        "y": 812,
        "w": 124,
        "h": 90
      },
      {
        "x": 1032,
        "y": 804,
        "w": 80,
        "h": 64
      },
      {
        "x": 1120,
        "y": 812,
        "w": 124,
        "h": 90
      },
      {
        "x": 1024,
        "y": 870,
        "w": 12,
        "h": 40
      },
      {
        "x": 1108,
        "y": 870,
        "w": 12,
        "h": 40
      }
    ],
    "porchLights": [
      {
        "x": 1030,
        "y": 866,
        "r": 74
      },
      {
        "x": 1114,
        "y": 866,
        "r": 74
      }
    ]
  },

  ...[false,true].map(east=>{
    const x=east?1260:704,side=east?'east':'west';
    return {id:'neepu-stone-'+side,spriteKey:'stone_wing_'+side,name: '石头楼群·'+(east?'东':'西')+'配楼',x,y:996,sortY:1318,
       colliders:[{x:x+(east?28:10),y:1070,w:144,h:246},{x:x+(east?14:154),y:1120,w:14,h:46}],
       porchLights:[{x:x+(east?14:168),y:1140,r:68}]}
  }),
  {
    "id": "neepu-teach2",
    "spriteKey": "teach2_main",
    "name": "第二教学楼",
    "x": 848,
    "y": 80,
    "sortY": 278,
    "colliders": [
      {
        "x": 870,
        "y": 196,
        "w": 88,
        "h": 104
      },
      {
        "x": 966,
        "y": 180,
        "w": 212,
        "h": 102
      },
      {
        "x": 1186,
        "y": 196,
        "w": 88,
        "h": 104
      },
      {
        "x": 1008,
        "y": 284,
        "w": 10,
        "h": 20
      },
      {
        "x": 1128,
        "y": 284,
        "w": 10,
        "h": 20
      }
    ],
    "porchLights": [
      {
        "x": 1072,
        "y": 276,
        "r": 108
      },
      {
        "x": 1026,
        "y": 290,
        "r": 64
      },
      {
        "x": 1118,
        "y": 290,
        "r": 64
      }
    ]
  },
  {
    "id": "xin_pavilion",
    "spriteKey": "xin_pavilion",
    "name": "芯园·八角水榭亭",
    "x": 1792,
    "y": 784,
    "sortY": 878,
    "colliders": [
      {
        "x": 1812,
        "y": 850,
        "w": 56,
        "h": 28
      }
    ],
    "porchLights": [
      {
        "x": 1840,
        "y": 858,
        "r": 92
      }
    ]
  },
  {
    "id": "neepu-teach1",
    "spriteKey": "teach1_main",
    "name": "第一教学楼",
    "x": 832,
    "y": 1504,
    "sortY": 1724,
    "colliders": [
      {
        "x": 848,
        "y": 1596,
        "w": 166,
        "h": 134
      },
      {
        "x": 1022,
        "y": 1584,
        "w": 100,
        "h": 136
      },
      {
        "x": 1130,
        "y": 1596,
        "w": 166,
        "h": 134
      },
      {
        "x": 1008,
        "y": 1720,
        "w": 14,
        "h": 28
      },
      {
        "x": 1122,
        "y": 1720,
        "w": 14,
        "h": 28
      }
    ],
    "porchLights": [
      {
        "x": 1072,
        "y": 1728,
        "r": 96
      },
      {
        "x": 1020,
        "y": 1728,
        "r": 64
      },
      {
        "x": 1124,
        "y": 1728,
        "r": 64
      }
    ]
  },
  {
    "id": "neepu-library-west",
    "spriteKey": "west_library",
    "name": "西区图书馆",
    "x": 1984,
    "y": 672,
    "sortY": 860,
    "colliders": [
      {
        "x": 2006,
        "y": 760,
        "w": 98,
        "h": 112
      },
      {
        "x": 2112,
        "y": 752,
        "w": 96,
        "h": 104
      },
      {
        "x": 2216,
        "y": 760,
        "w": 98,
        "h": 112
      },
      {
        "x": 2098,
        "y": 856,
        "w": 14,
        "h": 30
      },
      {
        "x": 2208,
        "y": 856,
        "w": 14,
        "h": 30
      }
    ],
    "porchLights": [
      {
        "x": 2160,
        "y": 848,
        "r": 104
      }
    ]
  },
  {
    "id": "neepu-computer",
    "spriteKey": "computer_bldg",
    "name": "计算机楼",
    "x": 1824,
    "y": 1120,
    "sortY": 1286,
    "colliders": [
      {
        "x": 1834,
        "y": 1192,
        "w": 64,
        "h": 98
      },
      {
        "x": 1906,
        "y": 1186,
        "w": 92,
        "h": 94
      },
      {
        "x": 2006,
        "y": 1192,
        "w": 64,
        "h": 98
      }
    ],
    "porchLights": [
      {
        "x": 1952,
        "y": 1282,
        "r": 80
      }
    ]
  }
];
export const passages = [
  {
    "id": "teach1-west-arcade",
    "source": [
      -417,
      1124
    ],
    "x": 930,
    "y": 1719
  },
  {
    "id": "teach1-east-arcade",
    "source": [
      555,
      1174
    ],
    "x": 1214,
    "y": 1719
  }
];

function newHall(key,name,x,y,w,h){
 return {id:'neepu-'+key,spriteKey:key,name,x,y,sortY:y+h-13,
   colliders:[{x:x+10,y:y+h-92,w:w-20,h:80}],porchLights:[{x:x+w/2,y:y+h-20,r:84}]}
}
BUILDING_INSTANCES.push(newHall('chemistry','化学楼',128,1088,384,192),newHall('sports-center','信息中心',1592,384,336,160));
