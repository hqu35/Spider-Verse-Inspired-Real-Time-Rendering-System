// @ts-check

import * as T from "three";
import { GrObject } from "CS559-Framework/GrObject.js";

const INK = 0x050510;

function mat(color, roughness = 0.55, metalness = 0.05) {
    void roughness;
    void metalness;
    return new T.MeshToonMaterial({ color });
}

const outlineMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });

function addOutline(mesh, scale = 1.045) {
    const outline = new T.Mesh(mesh.geometry, outlineMat);
    outline.position.set(0, 0, 0);
    outline.rotation.set(0, 0, 0);
    outline.scale.set(scale, scale, scale);
    mesh.add(outline);
    return outline;
}

function addBox(group, name, size, pos, material, outline = true) {
    const mesh = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.name = name;
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (outline) addOutline(mesh, 1.035);
    group.add(mesh);
    return mesh;
}

function makeRigidHexFrame(radius, thickness = 0.105) {
    const frame = new T.Group();
    const material = new T.MeshBasicMaterial({ color: 0xff6a00 });
    const depth = thickness * 0.95;
    const points = [];

    for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI * 2 / 6;
        points.push(new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }

    for (let i = 0; i < 6; i++) {
        const p0 = points[i];
        const p1 = points[(i + 1) % 6];
        const mid = new T.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
        const length = p0.distanceTo(p1) + thickness * 0.85;
        const edge = new T.Mesh(new T.BoxGeometry(length, thickness, depth), material);
        edge.name = `rigid orange hex edge ${i}`;
        edge.position.copy(mid);
        edge.rotation.z = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        addOutline(edge, 1.018);
        frame.add(edge);
    }

    return frame;
}

function makeCircleParticleTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(255,255,255,1)";
    ctx.beginPath();
    ctx.arc(48, 48, 44, 0, Math.PI * 2);
    ctx.fill();
    return new T.CanvasTexture(canvas);
}

export class PortalArch extends GrObject {
    constructor(x, z) {
        const group = new T.Group();
        super("Highlighted multiverse portal tunnel", group);
        group.position.set(x, 3.5, z);

        const baseMat = mat(0x2b2943);

        this.time = 0;
        this.hexFrames = [];
        this.particleSystems = [];

        const layers = [
            { radius: 1.55, z: 0.2, width: 0.2, spin: 0.42 },
            { radius: 2.05, z: -0.75, width: 0.24, spin: -0.34 },
            { radius: 2.55, z: -1.7, width: 0.28, spin: 0.26 },
            { radius: 3.05, z: -2.65, width: 0.32, spin: -0.2 },
            { radius: 3.55, z: -3.6, width: 0.36, spin: 0.16 }
        ];

        for (let i = 0; i < layers.length; i++) {
            const layer = layers[i];
            const frame = makeRigidHexFrame(layer.radius, layer.width);
            frame.name = `separated rigid orange hex layer ${i}`;
            frame.position.set(0, 2.6, layer.z);
            frame.rotation.z = Math.PI / 6 + i * 0.08;
            group.add(frame);
            this.hexFrames.push({ frame, spin: layer.spin });
        }

        addBox(group, "left portal base", [0.62, 1.2, 0.95], [-2.35, 0.6, 0], baseMat);
        addBox(group, "right portal base", [0.62, 1.2, 0.95], [2.35, 0.6, 0], baseMat);

        const particleTexture = makeCircleParticleTexture();
        this._addPortalParticles(group, particleTexture, {
            count: 40,
            size: 1.5,
            palette: [0x2ffbff, 0xff00bf, 0x050510],
            radius: 3.25,
            radiusJitter: 0.38,
            speed: 0.18,
            opacity: 1,
            phaseOffset: 0
        });
        this._addPortalParticles(group, particleTexture, {
            count: 46,
            size: 1.08,
            palette: [0xff00bf, 0x2ffbff, 0x050510],
            radius: 3.85,
            radiusJitter: 0.44,
            speed: 0.16,
            opacity: 1,
            phaseOffset: 0.28
        });
        this._addPortalParticles(group, particleTexture, {
            count: 52,
            size: 0.74,
            palette: [0x050510, 0x2ffbff, 0xff00bf],
            radius: 4.45,
            radiusJitter: 0.58,
            speed: 0.14,
            opacity: 1,
            phaseOffset: 0.54
        });
        this._addPortalParticles(group, particleTexture, {
            count: 44,
            size: 0.48,
            palette: [0xff00bf, 0x2ffbff, 0x050510],
            radius: 5.05,
            radiusJitter: 0.55,
            speed: 0.12,
            opacity: 1,
            phaseOffset: 0.82
        });
        this._updateParticles();
    }

    stepWorld(delta) {
        this.time += delta * 0.001;
        const spin = delta * 0.0012;
        for (let i = 0; i < this.hexFrames.length; i++) {
            const item = this.hexFrames[i];
            item.frame.rotation.z += spin * item.spin;
        }
        this._updateParticles();
    }

    _addPortalParticles(group, texture, options) {
        const { count, size, palette, radius, radiusJitter, speed, opacity, phaseOffset } = options;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const phases = [];
        const radii = [];
        const lanes = [];
        const clusters = [-2.75, -2.25, -1.75, -1.1, -0.35, 0.25, 0.92, 1.55, 2.15, 2.72];

        for (let i = 0; i < count; i++) {
            const color = new T.Color(palette[i % palette.length]);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            phases.push(clusters[i % clusters.length] + Math.floor(i / clusters.length) * 0.18 + Math.sin(i * 3.7) * 0.12 + phaseOffset);
            radii.push(radius + Math.sin(i * 2.1) * radiusJitter + (i % 4) * 0.08);
            lanes.push((i % 9) - 4);
        }

        const geometry = new T.BufferGeometry();
        geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new T.BufferAttribute(colors, 3));

        const material = new T.PointsMaterial({
            size,
            map: texture,
            vertexColors: true,
            transparent: true,
            opacity,
            alphaTest: 0.55,
            blending: T.NormalBlending,
            depthWrite: false
        });

        const points = new T.Points(geometry, material);
        points.name = "large matte portal swirl particles";
        group.add(points);
        this.particleSystems.push({ points, positions, phases, radii, lanes, speed });
    }

    _updateParticles() {
        for (const system of this.particleSystems) {
            for (let i = 0; i < system.phases.length; i++) {
                const phase = system.phases[i];
                const lane = system.lanes[i];
                const orbit = this.time * (system.speed + (i % 4) * 0.012) + phase;
                const wobble = Math.sin(this.time * 1.25 + phase) * 0.18;
                const radius = system.radii[i] + wobble;
                const ySquash = 0.62 + lane * 0.01;

                system.positions[i * 3] = Math.cos(orbit) * radius;
                system.positions[i * 3 + 1] = 2.6 + Math.sin(orbit) * radius * ySquash + lane * 0.06;
                system.positions[i * 3 + 2] = -0.72 - Math.sin(orbit + phase * 0.4) * 0.35 - (i % 4) * 0.04;
            }
            system.points.geometry.attributes.position.needsUpdate = true;
        }
    }
}
