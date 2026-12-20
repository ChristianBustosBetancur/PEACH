import "../src/main";
import { S } from "../src/state";
import { Demo } from "../src/demo";
import { show, REDUCED_MOTION } from "../src/dom";
import { AF } from "../src/affinity/model";
import * as flow from "../src/flow";
import * as results from "../src/results";
import * as map from "../src/affinity/controller";
import { afSelect, afKey } from "../src/affinity/graph";
import { afTab } from "../src/affinity/details";
import * as discoveries from "../src/affinity/discoveries";
import { downloadCarnet } from "../src/ticket";

Object.assign(window, { S, Demo, show, AF, ...flow, ...results, ...map, afSelect, afKey, afTab, ...discoveries, downloadCarnet, REDUCED_MOTION });
