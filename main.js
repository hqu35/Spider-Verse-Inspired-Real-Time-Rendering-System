// @ts-check

/**
 * Graphics Town prototype: a multiverse / comic-book theme park.
 * Note that we are mimicing NPR(Non-photorealistic rendering) effect in the very basic manner
 * The trick here is to cover the objects with a slightly bigger geometry, but only render
 * the inside, so that it could create a black-edge cartoon effect when we view the object from outside
 */

import * as T from "three";
import { GrObject } from "CS559-Framework/GrObject.js";
import { GrWorld } from "CS559-Framework/GrWorld.js";
import { WorldUI } from "CS559-Framework/WorldUI.js";
import { GltfGrObject } from "CS559-Framework/loaders.js";
import { PortalArch } from "./PortalArch.js";
import {Car} from "./ComicCar.js";


// Pre-defined colors
const RED = 0xc91f37;
const BLUE = 0x22a7f0;
const YELLOW = 0xffd84d;
const PURPLE = 0x7b4dff;
const DARK = 0x141624;
const WHITE = 0xf7f7f1;
const INK = 0x050510;

// material creation helper
function mat(color) {
    // toon shading material mimics animation character 
    return new T.MeshToonMaterial({ color });
}

const outlineMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });

function addOutline(mesh, scale = 1.045) {
    const outline = new T.Mesh(mesh.geometry, outlineMat);
    outline.scale.set(scale, scale, scale);
    mesh.add(outline);
    return outline;
}

// the following two helps build up boxes and cylinders
function addBox(group, name, size, pos, material, outline = true) {
    const mesh = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.name = name;
    mesh.position.set(pos[0], pos[1], pos[2]);
    // if outline ommited, or set to true, then addoutline, otherwise don't add outline.
    if (outline) addOutline(mesh, 1.035);
    group.add(mesh);
    return mesh;
}

function addCylinder(group, name, radius, depth, pos, material, radialSegments = 24, outline = true) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, radialSegments), material);
    mesh.name = name;
    mesh.position.set(pos[0], pos[1], pos[2]);
    // if outline ommited, or set to true, then addoutline, otherwise don't add outline.
    if (outline) addOutline(mesh, 1.045);
    group.add(mesh);
    return mesh;
}

function makeTextSprite(text, color = "#ffffff", background = "#101020") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#050510";
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#050510";
    ctx.lineWidth = 10;
    ctx.font = "bold 76px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2 + 5);
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 5);

    const texture = new T.CanvasTexture(canvas);
    const material = new T.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new T.Sprite(material);
    sprite.scale.set(3.4, 1.25, 1);
    return sprite;
}

/**
 * this class produces objects lying on the ground such as stripes, plaza, panel
 */
class ComicGround extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Multiverse midway plaza", group);

        const asphalt = mat(0x252838); // the plaza color
        const stripeRed = mat(RED);
        const stripeBlue = mat(BLUE);

        addBox(group, "main plaza", [34, 0.08, 34], [0, 0.02, 0], asphalt, false); // size, pos, color
        addBox(group, "red midway stripe", [34, 0.1, 0.35], [0, 0.08, -2.2], stripeRed, false);
        addBox(group, "blue midway stripe", [34, 0.1, 0.35], [0, 0.09, 2.2], stripeBlue, false);
        addBox(group, "center comic panel", [9, 0.12, 9], [0, 0.1, 0], mat(0x30344d), false);

        // the alternating stripes
        for (let i = -14; i <= 14; i += 4) {
            addBox(group, `yellow walkway mark ${i}`, [1.7, 0.14, 0.22], [i, 0.16, -2.2], mat(YELLOW), false);
            addBox(group, `white walkway mark ${i}`, [1.7, 0.14, 0.22], [i, 0.16, 2.2], mat(WHITE), false);
        }
    }
}

/**
 * this is the class that makes a Ferriswheel object
 */
class FerrisWheel extends GrObject {
    constructor(x, z) {
        const group = new T.Group();
        super("Highlighted spider-web ferris wheel", group);
        group.position.set(x, 0, z);

        const supportMat = mat(0x24273d);
        const wheelMat = mat(RED);
        const seatMat = mat(BLUE);

        // Recall that the object is already being added to the group in the helper function. no need to add to group again
        const leftSupport = addBox(group, "ferris support left", [0.22, 4.4, 0.22], [-1.6, 2.2, 0], supportMat);
        const rightSupport = addBox(group, "ferris support right", [0.22, 4.4, 0.22], [1.6, 2.2, 0], supportMat);
        leftSupport.rotation.z = -0.38;
        rightSupport.rotation.z = 0.38;

        this.wheel = new T.Group();
        this.wheel.position.y = 4.1;
        group.add(this.wheel);
        // the Rim
        const rim = new T.Mesh(new T.TorusGeometry(2.25, 0.08, 12, 72), wheelMat);
        this.wheel.add(rim);

        // the white spoke
        addOutline(rim, 1.04);
        for (let i = 0; i < 8; i++) {
            const spoke = addBox(this.wheel, `web wheel spoke ${i}`, [0.06, 4.4, 0.06], [0, 0, 0], mat(WHITE));
            spoke.rotation.z = i * Math.PI / 8;
        }

        // store each of the seats for later animation
        this.seats = [];
        for (let i = 0; i < 8; i++) {
            const seat = new T.Group();
            const a = 2 * i * Math.PI / 8;
            // polar coordinate of the circle
            seat.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0);
            addBox(seat, `swinging wheel gondola ${i}`, [0.55, 0.32, 0.42], [0, -0.22, 0], seatMat);
            this.wheel.add(seat);
            this.seats.push(seat);
        }
    }

    stepWorld(delta) {
        const d = delta * 0.00055;
        this.wheel.rotation.z += d;
        
        for (const seat of this.seats) {
            seat.rotation.z -= d;
        }
    
    }
}

// hierarchical modeling: group - rotor - assembly - seatGroup. assembly is the union of seat part and the swing/joint part
class WebSwingRide extends GrObject {
    constructor(x, z) {
        const group = new T.Group();
        super("Highlighted web swing ride", group);
        group.position.set(x, 0, z);

        addCylinder(group, "swing support", 0.35, 4.4, [0, 2.2, 0], mat(0x2a2f4f), 32); // radius, depth, pos
        addCylinder(group, "swing cap", 1.05, 0.3, [0, 4.5, 0], mat(RED), 32);

        this.rotor = new T.Group();
        this.rotor.position.y = 4.35;
        group.add(this.rotor);
        this.seats = [];

        for (let i = 0; i < 6; i++) {
            const assembly = new T.Group();
            assembly.rotation.y = i * Math.PI * 2 / 6;
            this.rotor.add(assembly);

            const seatGroup = new T.Group();
            seatGroup.position.set(0, 0, 2.7);
            assembly.add(seatGroup);

            addBox(assembly, `swing arm ${i}`, [0.08, 0.08, 2.7], [0, 0, 1.35], mat(YELLOW)); // yellow swing
            addBox(assembly, `swing top joint ${i}`, [0.22, 0.22, 0.22], [0, 0, 2.7], mat(WHITE)); // white joint 
            addBox(seatGroup, `web swing chain ${i}`, [0.045, 1.25, 0.045], [0, -0.62, 0], mat(WHITE)); // white chain
            addBox(seatGroup, `swing seat joint ${i}`, [0.18, 0.18, 0.18], [0, -1.25, 0], mat(YELLOW)); // yellow joint
            addBox(seatGroup, `web swing seat ${i}`, [0.45, 0.18, 0.42], [0, -1.47, 0], mat(BLUE)); // blue seat
            this.seats.push(seatGroup);
        }
    }

    stepWorld(delta) {
        this.rotor.rotation.y += delta * 0.0011;
        const lean = Math.sin(this.rotor.rotation.y * 2) * 0.12;
        for (const seat of this.seats) {
            seat.rotation.x = 0.22 + lean;
        }
    }
}

class MovingTram extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Rideable glitch tram", group);
        this.rideable = group;
        this.u = 0;

        const bodyMat = mat(0x22263d);
        addBox(group, "tram body", [1.7, 0.55, 2.6], [0, 0.55, 0], bodyMat);
        addBox(group, "tram windshield", [1.35, 0.36, 0.08], [0, 0.72, 1.33], mat(0x79e8ff));
        addBox(group, "tram red side stripe", [0.08, 0.12, 1.82], [-0.85, 0.72, 0], mat(RED)); // size, pos
        addBox(group, "tram blue side stripe", [0.08, 0.12, 1.82], [0.85, 0.48, 0], mat(BLUE));
        for (const x of [-0.65, 0.65]) {
            for (const z of [-0.85, 0.85]) {
                const wheel = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.18, 20), mat(0x050505));
                wheel.rotation.z = Math.PI / 2;
                wheel.position.set(x, 0.25, z);
                group.add(wheel);
            }
        }
    }

    stepWorld(delta) {
        this.u = (this.u + delta * 0.000045) % 1;
        const a = this.u * Math.PI * 2;
        const rx = 11;
        const rz = 7.5;
        this.objects[0].position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz);

        const dx = -Math.sin(a) * rx;
        const dz = Math.cos(a) * rz;
        this.objects[0].rotation.y = Math.atan2(dx, dz);
    }
}


class SpiderBot extends GrObject {
    constructor(x, z) {
        const group = new T.Group();
        super("Highlighted articulated spider-bot", group);
        group.position.set(x, 0, z);
        this.time = 0;

        addCylinder(group, "spider body", 0.65, 1.15, [0, 0.9, 0], mat(0x1d2032), 32).rotation.z = Math.PI / 2;
        addCylinder(group, "spider head", 0.38, 0.6, [0, 0.95, 0.72], mat(RED), 24).rotation.z = Math.PI / 2;
        addBox(group, "left eye", [0.12, 0.1, 0.05], [-0.15, 1.08, 1.13], mat(WHITE));
        addBox(group, "right eye", [0.12, 0.1, 0.05], [0.15, 1.08, 1.13], mat(WHITE));

        this.legs = [];
        for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
                const leg = new T.Group();
                leg.position.set(side * 0.58, 0.82, -0.48 + i * 0.32);

                const knee = new T.Group();
                knee.position.set(side * 0.82, -0.18, 0);
                knee.rotation.z = side * 0.55;
                leg.add(knee);

                const foot = new T.Group();
                foot.position.set(side * 0.58, -0.42, 0);
                foot.rotation.z = side * -0.4;
                knee.add(foot);

                addBox(leg, `spider hip joint ${side}-${i}`, [0.14, 0.14, 0.14], [0, 0, 0], mat(YELLOW));
                addBox(leg, `upper bot leg ${side}-${i}`, [0.88, 0.08, 0.08], [side * 0.42, -0.09, 0], mat(BLUE));
                addBox(knee, `spider knee joint ${side}-${i}`, [0.14, 0.14, 0.14], [0, 0, 0], mat(WHITE));
                addBox(knee, `lower bot leg ${side}-${i}`, [0.68, 0.08, 0.08], [side * 0.31, -0.22, 0], mat(YELLOW));
                addBox(foot, `spider foot ${side}-${i}`, [0.5, 0.08, 0.08], [side * 0.24, 0, 0], mat(BLUE));

                group.add(leg);
                this.legs.push({ leg, knee, side, i });
            }
        }
    }

    stepWorld(delta) {
        this.time += delta * 0.004;
        this.objects[0].rotation.y = Math.sin(this.time * 0.18) * 0.18;
        for (const part of this.legs) {
            const wave = Math.sin(this.time + part.i * 0.9) * 0.32;
            part.leg.rotation.z = part.side * (0.25 + wave);
            part.leg.rotation.y = Math.cos(this.time * 0.8 + part.i) * 0.12;
            part.knee.rotation.z = part.side * (0.45 - wave * 0.6);
        }
    }
}

class Booth extends GrObject {
    constructor(name, x, z, color) {
        const group = new T.Group();
        super(name, group);
        group.position.set(x, 0, z);

        addBox(group, "booth base", [2.3, 1.25, 1.65], [0, 0.65, 0], mat(0x262a42));
        addBox(group, "booth counter", [2.45, 0.18, 1.85], [0, 0.95, 0.05], mat(color));
        const roof = addBox(group, "booth roof", [2.65, 0.28, 1.95], [0, 1.45, 0], mat(color));
        roof.rotation.z = 0.06; // a bit offset to make it real
        // now place the three yellow light on top of the roof
        for (let i = -0.8; i <= 0.8; i += 0.8) {
            addBox(group, `comic light ${i}`, [0.18, 0.18, 0.18], [i, 1.66, 0.95], mat(YELLOW));
        }
    }
}

class WebCanopy extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Curved web canopy", group);
        const lineMat = mat(WHITE);

        for (let i = -3; i <= 3; i++) {
            // CatmullRomCurve, which uses four control points.
            // Reminder: P1-P3, the curve passes through p1 and p2, uses P0 and P3 to interpolate
            const curve = new T.CatmullRomCurve3([
                new T.Vector3(-6, 3.8, i * 0.75),
                new T.Vector3(-2.5, 5.4 + Math.abs(i) * 0.12, i * 0.35),
                new T.Vector3(2.5, 5.4 + Math.abs(i) * 0.12, -i * 0.35),
                new T.Vector3(6, 3.8, -i * 0.75)
            ]);

            // Create the tubular mesh
            const tube = new T.Mesh(new T.TubeGeometry(curve, 24, 0.035, 8, false), lineMat);
            group.add(tube);
        }

        // 5 concentric circles
        for (let i = 0; i < 5; i++) {
            const torus = new T.Mesh(new T.TorusGeometry(1.1 + i * 0.65, 0.025, 8, 80), lineMat);
            torus.position.y = 4.35;
            torus.scale.z = 0.25; // make it slightly elliptical
            torus.rotation.x = Math.PI / 2; // make it flat, i.e. parallel to the x-z plane
            group.add(torus);
        }
    }
}

class SpinningBillboard extends GrObject {
    constructor(x, z) {
        const group = new T.Group();
        super("Animated pop-art billboard", group);
        // position in world
        group.position.set(x, 0, z);

        this.time = 0;
        this.rot = new T.Group();
        group.add(this.rot);

        addBox(group, "billboard pole", [0.18, 2.4, 0.18], [0, 1.2, 0], mat(0x222222));

        this.panel = addBox(this.rot, "billboard panel", [2.8, 1.3, 0.16], [0, 2.55, 0], mat(YELLOW));

        // Store front and back bursts in the array for later animation effect
        this.bursts = [];

        // Add the back and fornt comic glitching bursts
        this.bursts.push(addBox(this.rot, "front red comic burst", [1.5, 0.42, 0.18],[0, 2.65, 0.1], mat(RED)));
        this.bursts.push(addBox(this.rot, "front blue comic burst", [2.05, 0.22, 0.19], [0, 2.35, 0.12], mat(BLUE)));
        this.bursts.push(addBox(this.rot, "back red comic burst", [1.5, 0.42, 0.18], [0, 2.65, -0.1], mat(RED)));
        this.bursts.push(addBox(this.rot, "back blue comic burst", [2.05, 0.22, 0.19], [0, 2.35, -0.12], mat(BLUE)));

        // Save the original positions/scales so the glitch can return to normal
        this.burstBase = this.bursts.map(burst => ({
            position: burst.position.clone(),
            scale: burst.scale.clone()
        }));
    }

    stepWorld(delta) {
        this.time += delta * 0.001;

        // Whole billboard rotation
        this.rot.rotation.y += delta * 0.0013;

        // A periodic glitch trigger.

        // A relatively short burst of time, which acts as the glitching effect
        const glitchOn = Math.sin(this.time ) > 0.65;

        for (let i = 0; i < this.bursts.length; i++) {
            const burst = this.bursts[i];
            const base = this.burstBase[i]; // original configuration of the same object

            if (glitchOn) {
                // Deterministic-looking jitter based on time and index (tiny movement)
                const jx = Math.sin(this.time * 70 + i * 11.3) * 0.08;
                const jy = Math.cos(this.time * 95 + i * 7.1) * 0.045;
                const jz = Math.sin(this.time * 110 + i * 5.6) * 0.035;

                burst.position.set(
                    base.position.x + jx,
                    base.position.y + jy,
                    base.position.z + jz
                );

                // all direction compression-stretching
                burst.scale.set(
                    base.scale.x * (1.0 + Math.sin(this.time * 80 + i) * 0.12),
                    base.scale.y * (1.0 + Math.cos(this.time * 65 + i) * 0.08),
                    base.scale.z * (1.0 + Math.cos(this.time * 70 + i) * 0.05)
                );
            } else {
                // Return to stable normal state
                burst.position.copy(base.position);
                burst.scale.copy(base.scale);
            }
        }
    }
}

// the buildings attached to the background panel
class SkylineBackdrop extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Comic skyline backdrop", group);

        const cityMats = [mat(0x22283d), mat(0x313957), mat(0x1b1f30)];
        for (let i = 0; i < 13; i++) {
            const h = 2.5 + (i % 4) * 1.15 + (i % 2) * 0.55;
            const x = -18 + i * 3;
            // main building body
            const b = addBox(group, `skyline tower ${i}`, [2.2, h, 1.2], [x, h / 2, -23], cityMats[i % cityMats.length]);
            b.rotation.y = (i % 2 ? 0.08 : -0.08); // some offset to make it more natural
            for (let y = 0.8; y < h - 0.3; y += 0.75) {
                for (let wx = -0.55; wx <= 0.55; wx += 0.55) { 
                    // since the building itself has x length 2.2, half legnth is 1.1, and we make the window positioned
                    // halfway between the building edge and the center of the building
                    
                    // color windows placed on each building
                    addBox(group, `window ${i}-${y}-${wx}`, [0.24, 0.18, 0.05], [x + wx, y, -22.37], mat(i % 3 === 0 ? BLUE : YELLOW));
                }
            }
        }

    }

}

// the background panel with orange-blue dots on it 
class HalftoneSkyPanel extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Pop-art halftone backdrop", group);

        // main body of the panel
        const back = addBox(group, "magenta sky panel", [35, 9, 0.16], [0, 4.9, -23.9], mat(0x201437), false);
        back.rotation.x = -0.02; // tiny offset

        const dotMats = [mat(0xff2cff), mat(0x26f2ff), mat(0xff7a1a)];

        // fake a random pattern using modular arithmatic 
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 24; col++) {
                if ((row + col) % 3 === 0) continue;
                const size = 0.06 + ((row + col) % 5) * 0.018;
                const dot = new T.Mesh(new T.CircleGeometry(size, 12), dotMats[(row + col) % dotMats.length]);
                dot.position.set(-16.5 + col * 1.45, 1.3 + row * 0.83, -23.6);
                group.add(dot);
            }
        }
    }
}
// this is the poker-card like panel in the background
class ComicPanelCity extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Highlighted comic panel city frames", group);

        const panelData = [
            [-8.4, 3.6, -14.4, 3.7, 5.2, RED, -0.28],
            [-4.0, 4.4, -15.2, 3.2, 6.1, BLUE, 0.18],
            [4.2, 3.8, -14.7, 3.9, 5.6, YELLOW, 0.24],
            [8.9, 4.6, -13.8, 3.4, 6.3, PURPLE, -0.18],
            [-15.8, 3.7, -2.4, 3.6, 5.3, BLUE, 0.2],
            [15.9, 4.1, -1.8, 3.3, 5.9, RED, -0.22]
        ];

        for (let i = 0; i < panelData.length; i++) {
            const [x, y, z, w, h, color, rz] = panelData[i];
            const frame = new T.Group();
            frame.position.set(x, y, z);
            frame.rotation.z = rz;
            // auto-rotation if the x coordinate of the panel gets far away from the center 
            if (Math.abs(x) > 14) frame.rotation.y = x > 0 ? -Math.PI / 2.8 : Math.PI / 2.8;
            group.add(frame);

            // the panel body
            addBox(frame, `comic panel color slab ${i}`, [w, h, 0.08], [0, 0, 0], mat(0x15182b), false);
            addBox(frame, `comic panel top border ${i}`, [w + 0.28, 0.16, 0.14], [0, h / 2, 0.05], mat(color));
            addBox(frame, `comic panel bottom border ${i}`, [w + 0.28, 0.16, 0.14], [0, -h / 2, 0.05], mat(color));
            addBox(frame, `comic panel left border ${i}`, [0.16, h + 0.28, 0.14], [-w / 2, 0, 0.05], mat(color));
            addBox(frame, `comic panel right border ${i}`, [0.16, h + 0.28, 0.14], [w / 2, 0, 0.05], mat(color));

            // the dots on the surface 
            for (let row = 0; row < 5; row++) {
                for (let col = 0; col < 4; col++) {
                    if ((row + col + i) % 2 === 0) continue;
                    const dot = new T.Mesh(new T.CircleGeometry(0.08 + row * 0.01, 12), mat(color));
                    dot.position.set(-w * 0.32 + col * w * 0.2, -h * 0.28 + row * h * 0.13, 0.12);
                    frame.add(dot);
                }
            }
        }
    }
}

// the halfTone dots on the ground
class HalftoneGroundZones extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Highlighted ben-day dot ground zones", group);

        const zones = [
            { x: -15, z: 0.6, color: RED, radius: 3.2 },
            { x: -1.6, z: 12.6, color: BLUE, radius: 3.7 },
            { x: 0, z: -10, color: 0xff2cff, radius: 4.4 }
        ];

        for (let zi = 0; zi < zones.length; zi++) {
            const zone = zones[zi];
            for (let ix = -5; ix <= 5; ix++) {
                for (let iz = -5; iz <= 5; iz++) {
                    const dist = Math.sqrt(ix * ix + iz * iz);
                    if (dist > 5.1 || (ix + iz + zi) % 2 === 0) continue;
                    const dot = new T.Mesh(
                        new T.CircleGeometry((0.17 + (5 - dist) * 0.025) * zone.radius / 3.5, 16),
                        new T.MeshBasicMaterial({
                            color: zone.color,
                            transparent: true,
                            opacity: 0.58,
                            side: T.DoubleSide
                        })
                    );
                    dot.rotation.x = -Math.PI / 2;
                    dot.position.set(zone.x + ix * zone.radius * 0.24, 0.19, zone.z + iz * zone.radius * 0.24);
                    group.add(dot);
                }
            }
        }
    }
}

class ActionWordSigns extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Highlighted comic action word signs", group);

        const signs = [
            { text: "THWIP!", color: "#2ffbff", bg: "#53136f", x: -5.2, y: 5.2, z: -7.2, rz: -0.18 },
            { text: "GLITCH", color: "#ff7a1a", bg: "#17172d", x: 5.6, y: 4.6, z: -8.4, rz: 0.22 },
            { text: "BAM!", color: "#ffd84d", bg: "#7b1028", x: -10.6, y: 3.2, z: 8.7, rz: 0.16 }
        ];

        for (const sign of signs) {
            const sprite = makeTextSprite(sign.text, sign.color, sign.bg);
            sprite.position.set(sign.x, sign.y, sign.z);
            sprite.rotation.z = sign.rz;
            group.add(sprite);
        }
    }
}

class GlitchEchoes extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Highlighted red cyan glitch echoes", group);
        this.time = 0;
        this.echoes = [];

        const anchors = [
            { x: -15, z: 0.6, h: 5.9, w: 1.65 },
            { x: -1.6, z: 12.6, h: 6.5, w: 1.9 }
        ];
        const colors = [0xff255d, 0x2ffbff, 0xffd84d];

        for (let ai = 0; ai < anchors.length; ai++) {
            const anchor = anchors[ai];
            for (let i = 0; i < 3; i++) {
                const material = new T.MeshBasicMaterial({
                    color: colors[i],
                    transparent: true,
                    opacity: 0.22,
                    depthWrite: false,
                    side: T.DoubleSide,
                    blending: T.AdditiveBlending
                });
                const echo = new T.Mesh(new T.PlaneGeometry(anchor.w, anchor.h), material);
                echo.position.set(anchor.x + (i - 1) * 0.38, anchor.h * 0.52, anchor.z - 0.55 - i * 0.08);
                echo.rotation.y = ai === 0 ? 0.1 : -0.22;
                echo.rotation.z = (i - 1) * 0.035;
                group.add(echo);
                this.echoes.push({ echo, baseX: echo.position.x, baseZ: echo.position.z, i });
            }
        }
    }

    stepWorld(delta) {
        this.time += delta * 0.003;
        for (const item of this.echoes) {
            item.echo.position.x = item.baseX + Math.sin(this.time + item.i * 1.7) * 0.08;
            item.echo.position.z = item.baseZ + Math.cos(this.time * 0.7 + item.i) * 0.04;
            item.echo.material.opacity = 0.14 + 0.12 * (0.5 + 0.5 * Math.sin(this.time * 1.8 + item.i));
        }
    }
}

class GlitchDistortionField extends GrObject {
    constructor() {
        const group = new T.Group();
        super("Highlighted dimensional glitch distortion field", group);
        this.time = 0;
        this.fragments = [];

        const zones = [
            { x: 0, y: 4.7, z: -8.7, w: 6.8, h: 4.8, count: 34, ry: 0 },
            { x: -15, y: 3.5, z: -0.35, w: 3.4, h: 5.1, count: 20, ry: 0.08 },
            { x: -1.6, y: 3.8, z: 11.35, w: 4.0, h: 5.5, count: 22, ry: -0.18 }
        ];
        const colors = [0xff174f, 0x2ffbff, 0x00ff75, 0xffd84d, 0xff2cff];

        const makeTriangle = (size, skew) => {
            const geometry = new T.BufferGeometry();
            const points = new Float32Array([
                -size * 0.55, -size * 0.35, 0,
                size * 0.62, -size * 0.22 + skew, 0,
                -size * 0.16, size * 0.72, 0
            ]);
            geometry.setAttribute("position", new T.BufferAttribute(points, 3));
            geometry.setIndex([0, 1, 2]);
            geometry.computeVertexNormals();
            return geometry;
        };

        for (let zi = 0; zi < zones.length; zi++) {
            const zone = zones[zi];
            for (let i = 0; i < zone.count; i++) {
                const size = 0.38 + (i % 5) * 0.12;
                const material = new T.MeshBasicMaterial({
                    color: colors[(i + zi) % colors.length],
                    transparent: true,
                    opacity: 0.24,
                    depthWrite: false,
                    side: T.DoubleSide,
                    blending: T.AdditiveBlending
                });
                const fragment = new T.Mesh(makeTriangle(size, ((i % 3) - 1) * 0.14), material);
                const col = (i % 7) / 6 - 0.5;
                const row = Math.floor(i / 7) / Math.max(1, Math.ceil(zone.count / 7) - 1) - 0.5;
                fragment.position.set(
                    zone.x + col * zone.w + Math.sin(i * 4.9) * 0.3,
                    zone.y + row * zone.h + Math.cos(i * 2.7) * 0.25,
                    zone.z - 0.03 * i
                );
                fragment.rotation.set(
                    Math.sin(i * 1.7) * 0.2,
                    zone.ry + Math.cos(i * 0.9) * 0.18,
                    i * 0.71
                );
                group.add(fragment);

                const edge = new T.LineSegments(
                    new T.EdgesGeometry(fragment.geometry),
                    new T.LineBasicMaterial({
                        color: colors[(i + zi + 2) % colors.length],
                        transparent: true,
                        opacity: 0.42,
                        blending: T.AdditiveBlending,
                        depthWrite: false
                    })
                );
                fragment.add(edge);

                this.fragments.push({
                    mesh: fragment,
                    baseX: fragment.position.x,
                    baseY: fragment.position.y,
                    baseZ: fragment.position.z,
                    baseRotZ: fragment.rotation.z,
                    baseScale: 0.82 + (i % 4) * 0.16,
                    phase: i * 0.73 + zi * 1.9,
                    zone: zi
                });
            }
        }

        for (let i = 0; i < 18; i++) {
            const material = new T.MeshBasicMaterial({
                color: colors[i % colors.length],
                transparent: true,
                opacity: 0.2,
                depthWrite: false,
                side: T.DoubleSide,
                blending: T.AdditiveBlending
            });
            const shard = new T.Mesh(new T.PlaneGeometry(0.07 + (i % 3) * 0.035, 1.0 + (i % 4) * 0.42), material);
            shard.position.set(-3.6 + i * 0.45, 3.1 + (i % 5) * 0.45, -8.2 - (i % 6) * 0.2);
            shard.rotation.set(0.3 * Math.sin(i), 0.55 * Math.cos(i), i * 0.47);
            group.add(shard);
            this.fragments.push({
                mesh: shard,
                baseX: shard.position.x,
                baseY: shard.position.y,
                baseZ: shard.position.z,
                baseRotZ: shard.rotation.z,
                baseScale: 1,
                phase: i * 1.13 + 9,
                zone: 3
            });
        }
    }

    stepWorld(delta) {
        this.time += delta * 0.004;
        for (const item of this.fragments) {
            const pulse = Math.sin(this.time * 2.6 + item.phase);
            const snap = Math.sign(Math.sin(this.time * 7.5 + item.phase * 1.7));
            const jitterX = Math.sin(this.time * 10.5 + item.phase) * 0.1 + snap * 0.08;
            const jitterY = Math.cos(this.time * 8.2 + item.phase * 0.8) * 0.055;
            const scale = item.baseScale * (0.72 + 0.5 * (0.5 + 0.5 * pulse));

            item.mesh.position.x = item.baseX + jitterX * (item.zone === 0 ? 1.45 : 0.85);
            item.mesh.position.y = item.baseY + jitterY;
            item.mesh.position.z = item.baseZ + Math.cos(this.time * 3.2 + item.phase) * 0.04;
            item.mesh.rotation.z = item.baseRotZ + pulse * 0.12 + snap * 0.035;
            item.mesh.scale.set(scale, scale * (0.85 + 0.25 * Math.abs(pulse)), 1);
            item.mesh.material.opacity = 0.06 + 0.42 * Math.max(0, pulse);
        }
    }
}

class AnimatedGltfGrObject extends GltfGrObject {
    constructor(params = {}) {
        const originalCallback = params.callback;
        super({
            ...params,
            callback: (self) => {
                const root = self.objects[0];
                self.bindJumpRig(root);
                self.applyMilesSkinGlitch(root);
                if (originalCallback) originalCallback(self);
            }
        });
        this.time = 0;
        this.baseY = undefined;
        this.baseRotationY = undefined;
        this.jumpBones = {};
        this.restRotations = new Map();
        this.glitchUniforms = [];
    }

    bindJumpRig(root) {
        if (!root) return;
        const boneNames = {
            hips: "mixamorigHips_98",
            spine: "mixamorigSpine_87",
            chest: "mixamorigSpine2_85",
            leftShoulder: "mixamorigLeftShoulder_45",
            leftArm: "mixamorigLeftArm_44",
            leftForeArm: "mixamorigLeftForeArm_43",
            leftHand: "mixamorigLeftHand_42",
            rightShoulder: "mixamorigRightShoulder_84",
            rightArm: "mixamorigRightArm_83",
            rightForeArm: "mixamorigRightForeArm_82",
            rightHand: "mixamorigRightHand_81",
            leftUpLeg: "mixamorigLeftUpLeg_92",
            leftLeg: "mixamorigLeftLeg_91",
            leftFoot: "mixamorigLeftFoot_90",
            rightUpLeg: "mixamorigRightUpLeg_97",
            rightLeg: "mixamorigRightLeg_96",
            rightFoot: "mixamorigRightFoot_95"
        };

        for (const [key, name] of Object.entries(boneNames)) {
            const bone = root.getObjectByName(name);
            if (bone) {
                this.jumpBones[key] = bone;
                this.restRotations.set(bone, bone.rotation.clone());
            }
        }
    }

    poseBone(name, x = 0, y = 0, z = 0) {
        const bone = this.jumpBones[name];
        const rest = this.restRotations.get(bone);
        if (!bone || !rest) return;
        bone.rotation.set(rest.x + x, rest.y + y, rest.z + z);
    }

    applyMilesSkinGlitch(root) {
        if (!root) return;

        const patchMaterial = (material) => {
            const patched = material.clone();
            patched.onBeforeCompile = (shader) => {
                const timeUniform = { value: 0 };
                const strengthUniform = { value: 0 };
                shader.uniforms.uMilesGlitchTime = timeUniform;
                shader.uniforms.uMilesGlitchStrength = strengthUniform;
                this.glitchUniforms.push({ time: timeUniform, strength: strengthUniform });

                shader.vertexShader = shader.vertexShader.replace(
                    "void main() {",
                    `
                    uniform float uMilesGlitchTime;
                    uniform float uMilesGlitchStrength;
                    varying float vMilesGlitchBand;
                    varying float vMilesBlackBand;
                    varying float vMilesGlitchSeed;
                    void main() {
                    `
                );
                shader.vertexShader = shader.vertexShader.replace(
                    "#include <begin_vertex>",
                    `
                    #include <begin_vertex>
                    float milesStripeA = step(0.76, fract(position.y * 8.5 + uMilesGlitchTime * 7.5));
                    float milesStripeB = step(0.9, fract(position.y * 15.0 - uMilesGlitchTime * 13.0));
                    float milesPulse = step(0.28, sin(uMilesGlitchTime * 8.0 + position.y * 2.3));
                    float milesBand = max(milesStripeA, milesStripeB) * milesPulse;
                    float milesSnap = sign(sin(uMilesGlitchTime * 51.0 + position.y * 8.0));
                    transformed.x += milesBand * uMilesGlitchStrength * (0.34 * milesSnap + sin(position.y * 18.0 + uMilesGlitchTime * 28.0) * 0.12);
                    transformed.z += milesBand * uMilesGlitchStrength * cos(position.x * 9.0 + uMilesGlitchTime * 24.0) * 0.1;
                    vMilesGlitchBand = milesBand;
                    vMilesBlackBand = milesStripeB * milesPulse * step(0.5, fract(position.x * 5.0 + uMilesGlitchTime));
                    vMilesGlitchSeed = fract(position.y * 0.73 + position.x * 1.41 + uMilesGlitchTime * 2.0);
                    `
                );

                shader.fragmentShader = shader.fragmentShader.replace(
                    "void main() {",
                    `
                    uniform float uMilesGlitchStrength;
                    varying float vMilesGlitchBand;
                    varying float vMilesBlackBand;
                    varying float vMilesGlitchSeed;
                    void main() {
                    `
                );
                shader.fragmentShader = shader.fragmentShader.replace(
                    "#include <color_fragment>",
                    `
                    #include <color_fragment>
                    vec3 milesCyan = vec3(0.18, 0.98, 1.0);
                    vec3 milesPink = vec3(1.0, 0.0, 0.72);
                    vec3 milesInk = vec3(0.02, 0.02, 0.06);
                    vec3 milesGlitchColor = mix(milesPink, milesCyan, step(0.5, vMilesGlitchSeed));
                    diffuseColor.rgb = mix(diffuseColor.rgb, milesGlitchColor, uMilesGlitchStrength * vMilesGlitchBand * 0.82);
                    diffuseColor.rgb = mix(diffuseColor.rgb, milesInk, uMilesGlitchStrength * vMilesBlackBand * 0.95);
                    `
                );
            };
            patched.needsUpdate = true;
            return patched;
        };

        root.traverse((child) => {
            if (!child.isMesh || !child.material) return;
            child.material = Array.isArray(child.material)
                ? child.material.map((material) => patchMaterial(material))
                : patchMaterial(child.material);
        });
    }

    stepWorld(delta) {
        const root = this.objects[0];
        if (root) {
            if (this.baseY === undefined) this.baseY = root.position.y;
            if (this.baseRotationY === undefined) this.baseRotationY = root.rotation.y;
            this.time += delta * 0.001;

            const breathe = Math.sin(this.time * 1.8);
            const forearmWave = (Math.sin(this.time * 2.2) + 1) / 2;

            root.position.y = this.baseY + breathe * 0.04;
            root.rotation.y = this.baseRotationY + breathe * 0.035;
            root.rotation.z = 0;

            this.poseBone("hips", 0, 0, 0);
            this.poseBone("spine", breathe * 0.03, 0, 0);
            this.poseBone("chest", -0.05, 0, breathe * 0.02);

            this.poseBone("leftShoulder", 0, 0, 0);
            this.poseBone("leftArm", 0, 0, 0);
            this.poseBone("leftForeArm", 0, 0, 0);
            this.poseBone("leftHand", 0, 0, 0);

            this.poseBone("rightShoulder", 0.02, -0.02, 0.08);
            this.poseBone("rightArm", -0.35, -0.04, 0.18);
            this.poseBone("rightForeArm", 0, 0, -0.85 + forearmWave * 1.25);
            this.poseBone("rightHand", 0, 0, -0.2 + forearmWave * 0.4);

            this.poseBone("leftUpLeg", 0, 0, 0);
            this.poseBone("leftLeg", 0, 0, 0);
            this.poseBone("leftFoot", 0, 0, 0);
            this.poseBone("rightUpLeg", 0, 0, 0);
            this.poseBone("rightLeg", 0, 0, 0);
            this.poseBone("rightFoot", 0, 0, 0);

            const rawGlitch = Math.sin(this.time * 1.35);
            const glitchStrength = rawGlitch > 0.18 ? 0.85 + Math.sin(this.time * 42.0) * 0.15 : 0;
            for (const uniforms of this.glitchUniforms) {
                uniforms.time.value = this.time;
                uniforms.strength.value = glitchStrength;
            }
        }
    }
}

const div = document.getElementById("div1");
if (div) {
    const world = await GrWorld.new({
        where: div,
        width: 900,
        height: 650,
        webgpu: false,
        groundplanesize: 42,
        groundplanecolor: "#171b28",
        background: "#090b14",
        lookfrom: new T.Vector3(18, 16, 28),
        lookat: new T.Vector3(0, 2, 0),
        lightBrightness: 2.8,
        ambient: 0.75
    });

    const townScale = 1.18;
    function addTownObject(object, scale = townScale) {
        object.objects.forEach(obj => obj.scale.multiplyScalar(scale));
        world.add(object);
        return object;
    }


    const panelBack = new HalftoneSkyPanel();
    addTownObject(panelBack);

    const panelRight = new HalftoneSkyPanel();
    panelRight.objects[0].rotation.set(0, Math.PI / 2, 0);
    addTownObject(panelRight);


    const panelLeft = new HalftoneSkyPanel();
    panelLeft.objects[0].rotation.set(0, -Math.PI / 2, 0);
    addTownObject(panelLeft);


    const skyBack = new SkylineBackdrop();
    addTownObject(skyBack);

    const skyRight = new SkylineBackdrop();
    skyRight.objects[0].rotation.set(0, Math.PI / 2, 0);
    addTownObject(skyRight);

    const skyLeft = new SkylineBackdrop();
    skyLeft.objects[0].rotation.set(0, -Math.PI / 2, 0);
    addTownObject(skyLeft);



    world.add(new ComicGround());
    addTownObject(new WebCanopy());
    // Adjust the position of the background board position
    addTownObject(new ComicPanelCity());
    addTownObject(new HalftoneGroundZones());
    addTownObject(new ActionWordSigns());
    addTownObject(new GlitchEchoes());
    addTownObject(new GlitchDistortionField());
    addTownObject(new PortalArch(0, 30), 1.5);
    addTownObject(new FerrisWheel(-16.2, 12.6));
    addTownObject(new WebSwingRide(16.5, 9.2));
    addTownObject(new MovingTram());
    addTownObject(new SpiderBot(14.8, -10.8), 3);
    addTownObject(new SpinningBillboard(-14.8, -12.5), 2.5);
    addTownObject(new Booth("Ryan", 13.8, 14.2, "blue"));
    addTownObject(new Car({ color: "royalblue", accent: "white", size: 0.9, x: -6, y:0, z:0}), 1.0);

    const miles = new AnimatedGltfGrObject({
        name: "Highlighted Miles Morales hero model",
        gltf: "../models/three/miles_morales_across_the_spider_verse.glb",
        norm: 12.5,
        x: 0,
        y: 0,
        z: 0
    });
    miles.objects[0].rotation.y = 0.05;
    addTownObject(miles);

    const spot = new GltfGrObject({
        name: "Highlighted Spot villain model",
        gltf: "../models/three/the_spot_spiderverse_rigged.glb",
        norm: 15.5,
        x: -3.0,
        y: 0,
        z: 17
    });
    spot.objects[0].scale.multiplyScalar(1.7);
    addTownObject(spot);

    for (const name of [
        "Highlighted multiverse portal tunnel",
        "Highlighted Miles Morales hero model",
        "Highlighted Spot villain model",
        "Highlighted spider-web ferris wheel",
        "Highlighted web swing ride",
        "Rideable glitch tram",
        "Highlighted articulated spider-bot",
        "Curved web canopy",
        "Pop-art halftone backdrop",
        "Highlighted comic panel city frames",
        "Highlighted ben-day dot ground zones",
        "Highlighted comic action word signs",
        "Highlighted red cyan glitch echoes",
        "Highlighted dimensional glitch distortion field"
    ]) {
        const object = world.objects.find(ob => ob.name === name);
        if (object) object.highlighted = true;
    }

    // @ts-ignore - the framework examples attach UI to the world object too
    world.ui = new WorldUI(world, -1, div);
    world.go();
} else {
    alert("Can't find Div for GrTown!");
}

// 2026 Workbook
