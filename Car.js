// @ts-check

import * as T from "three";
import { GrObject } from "CS559-Framework/GrObject.js";

// define your vehicles here - remember, they need to be imported
// into the "main" program

let carCount = 0;

/**
 * Car class -- input parameters are:
 * color, accent, window, x, y, z, size
 */
export class Car extends GrObject {
    constructor(params = {}) {
        let car = new T.Group();

        const bodyColor = params.color || "#c1121f";
        const accentColor = params.accent || "#111111";
        const windowColor = params.window || "#bcd7ea";
        const wheelColor = "#222222";
        const rimColor = "#b0b0b0";

        // Materials
        const bodyMat = new T.MeshStandardMaterial({
            color: bodyColor,
            roughness: 0.35,
            metalness: 0.25
        });

        const accentMat = new T.MeshStandardMaterial({
            color: accentColor,
            roughness: 0.5,
            metalness: 0.2
        });

        const windowMat = new T.MeshStandardMaterial({
            color: windowColor,
            roughness: 0.15,
            metalness: 0.1,
            transparent: true,
            opacity: 0.8
        });

        const wheelMat = new T.MeshStandardMaterial({
            color: wheelColor,
            roughness: 0.9,
            metalness: 0.1
        });

        const rimMat = new T.MeshStandardMaterial({
            color: rimColor,
            roughness: 0.4,
            metalness: 0.8
        });

        const lightMat = new T.MeshStandardMaterial({
            color: "#fff8cc",
            emissive: "#fff2aa",
            emissiveIntensity: 0.4
        });

        const tailMat = new T.MeshStandardMaterial({
            color: "#aa0000",
            emissive: "#550000",
            emissiveIntensity: 0.35
        });

        // Helper: make a wedge with x = length direction, y = height, z = depth
        function makeWedge(length, leftHeight, rightHeight, depth, mat) {
            let shape = new T.Shape();
            shape.moveTo(0, 0);
            shape.lineTo(length, 0);
            shape.lineTo(length, rightHeight);
            shape.lineTo(0, leftHeight);
            shape.closePath();

            let geom = new T.ExtrudeGeometry(shape, {
                steps: 1,
                depth: depth,
                bevelEnabled: false
            });
            geom.center();

            let mesh = new T.Mesh(geom, mat);
            return mesh;
        }

        // Main lower body
        let base = new T.Mesh(
            new T.BoxGeometry(4.2, 0.9, 2.2),
            bodyMat
        );
        base.position.y = 0.95;
        car.add(base);

        // Upper cabin
        let cabin = new T.Mesh(
            new T.BoxGeometry(2.05, 0.85, 1.5),
            bodyMat
        );
        cabin.position.set(0.1, 1.72, 0);
        car.add(cabin);

        let hood = makeWedge(0.8, 0.8, 0.18, 1.5, bodyMat);
        hood.position.set(1.53, 1.725, 0);
        car.add(hood);

        let rearTop = makeWedge(1.0, 0.15, 0.9, 1.5, bodyMat);
        rearTop.position.set(-1.4, 1.675, 0);
        car.add(rearTop);

        // Side windows
        let leftFrontWindow = new T.Mesh(
            new T.BoxGeometry(0.7, 0.4, 0.05),
            windowMat
        );
        leftFrontWindow.position.set(0.62, 1.68, 0.78);
        car.add(leftFrontWindow);

        let rightFrontWindow = new T.Mesh(
            new T.BoxGeometry(0.7, 0.4, 0.05),
            windowMat
        );
        rightFrontWindow.position.set(0.62, 1.68, -0.78);
        car.add(rightFrontWindow);

        let leftRearWindow = new T.Mesh(
            new T.BoxGeometry(0.58, 0.34, 0.05),
            windowMat
        );
        leftRearWindow.position.set(-0.48, 1.7, 0.78);
        car.add(leftRearWindow);

        let rightRearWindow = new T.Mesh(
            new T.BoxGeometry(0.58, 0.34, 0.05),
            windowMat
        );
        rightRearWindow.position.set(-0.48, 1.7, -0.78);
        car.add(rightRearWindow);

        // Middle pillars
        let leftPillar = new T.Mesh(
            new T.BoxGeometry(0.06, 0.58, 0.06),
            accentMat
        );
        leftPillar.position.set(0.02, 1.68, 0.78);
        car.add(leftPillar);

        let rightPillar = new T.Mesh(
            new T.BoxGeometry(0.06, 0.58, 0.06),
            accentMat
        );
        rightPillar.position.set(0.02, 1.68, -0.78);
        car.add(rightPillar);

        // Front glass, make them parallel to hood / rearTop

        // Front windshield: parallel to hood top

        let frontWindshield = new T.Mesh(
        new T.BoxGeometry(0.06, 1, 1.34),
        windowMat
        );
        frontWindshield.position.set(1.53, 1.815, 0);
        frontWindshield.rotation.z = Math.PI / 3.5;
        car.add(frontWindshield);

        // Wheels
        function makeWheel(x, z) {
            let wheelGroup = new T.Group();

            let tire = new T.Mesh(
                new T.CylinderGeometry(0.43, 0.43, 0.38, 24),
                wheelMat
            );
            tire.rotation.z = Math.PI / 2;
            wheelGroup.add(tire);

            let rim = new T.Mesh(
                new T.CylinderGeometry(0.23, 0.23, 0.4, 16),
                rimMat
            );
            rim.rotation.z = Math.PI / 2;
            wheelGroup.add(rim);

            wheelGroup.position.set(x, 0.43, z);
            return wheelGroup;
        }

        car.add(makeWheel(1.25, 1.05));
        car.add(makeWheel(1.25, -1.05));
        car.add(makeWheel(-1.25, 1.05));
        car.add(makeWheel(-1.25, -1.05));

        // Wheel covers / side fenders
        function makeFender(x, z) {
            let fender = new T.Mesh(
                new T.BoxGeometry(0.85, 0.28, 0.18),
                accentMat
            );
            fender.position.set(x, 0.95, z);
            return fender;
        }

        car.add(makeFender(1.25, 1.02));
        car.add(makeFender(1.25, -1.02));
        car.add(makeFender(-1.25, 1.02));
        car.add(makeFender(-1.25, -1.02));

        // Headlights / grille
        let headlight1 = new T.Mesh(
            new T.BoxGeometry(0.16, 0.18, 0.32),
            lightMat
        );
        headlight1.position.set(2.12, 1.0, 0.65);
        car.add(headlight1);

        let headlight2 = new T.Mesh(
            new T.BoxGeometry(0.16, 0.18, 0.32),
            lightMat
        );
        headlight2.position.set(2.12, 1.0, -0.65);
        car.add(headlight2);

        let grille = new T.Mesh(
            new T.BoxGeometry(0.12, 0.35, 0.95),
            accentMat
        );
        grille.position.set(2.13, 0.88, 0);
        car.add(grille);

        // Taillights
        let tail1 = new T.Mesh(
            new T.BoxGeometry(0.12, 0.2, 0.3),
            tailMat
        );
        tail1.position.set(-2.12, 1.0, 0.68);
        car.add(tail1);

        let tail2 = new T.Mesh(
            new T.BoxGeometry(0.12, 0.2, 0.3),
            tailMat
        );
        tail2.position.set(-2.12, 1.0, -0.68);
        car.add(tail2);

        // Side stripe
        let stripeGeo = new T.BoxGeometry(3.6, 0.12, 0.06);

        let stripe1 = new T.Mesh(stripeGeo, accentMat);
        stripe1.position.set(0, 1.08, 1.11);
        car.add(stripe1);

        let stripe2 = new T.Mesh(stripeGeo, accentMat);
        stripe2.position.set(0, 1.08, -1.11);
        car.add(stripe2);

        // Rear spoiler
        let spoilerStand1 = new T.Mesh(
            new T.BoxGeometry(0.08, 0.28, 0.08),
            accentMat
        );
        spoilerStand1.position.set(-1.8, 1.65, 0.5);
        car.add(spoilerStand1);

        let spoilerStand2 = new T.Mesh(
            new T.BoxGeometry(0.08, 0.28, 0.08),
            accentMat
        );
        spoilerStand2.position.set(-1.8, 1.65, -0.5);
        car.add(spoilerStand2);

        let spoiler = new T.Mesh(
            new T.BoxGeometry(0.65, 0.08, 1.3),
            accentMat
        );
        spoiler.position.set(-1.8, 1.82, 0);
        car.add(spoiler);

        // Front bumper lip
        let bumper = new T.Mesh(
            new T.BoxGeometry(0.2, 0.12, 1.9),
            accentMat
        );
        bumper.position.set(2.05, 0.55, 0);
        car.add(bumper);

        // Put the car at requested position
        car.position.x = params.x || 0;
        car.position.y = params.y || 0;
        car.position.z = params.z || 0;

        if (params.size) {
            car.scale.set(params.size, params.size, params.size);
        }

        super(`Car-${carCount++}`, car);
    }
}