fn main() {
    let cuadrado = vec![
        [0.0, 0.0, 0.0],
        [4.0, 0.0, 0.0],
        [4.0, 4.0, 0.0],
        [0.0, 4.0, 0.0],
    ];

    let area = lazada(&cuadrado, false);
    println!("El area plana es: {}", area);
}
fn corregir_coordenadas_utm(x_media:f64,z_media:f64) ->f64{
    const R: f64 = 6_371_000.0; // el radio promedio de la tierra.
    const K0:f64 = 0.9996; // Factor de escala en el meridiano central UTM
    const FALSO_ESTE:f64 = 500_000.0; // se pone un falso este para evitar dividir por 0,se pone 500_000 por convención.

    let dx = x_media - FALSO_ESTE;
    let k = K0 * (1.0 + (dx * dx) / (2.0 * R * R));

    let factor_elevacion = (R + z_media) / R;
    let factor_area = (factor_elevacion / k).powi(2);
    factor_area
}
fn lazada(puntos: &[[f64; 3]], utm: bool) -> f64 {
    let n = puntos.len();
    if n < 3 {
        return 0.0;
    }

    let mut suma = puntos[0][0] * (puntos[1][1] - puntos[n - 1][1]);
    for i in 1..(n - 1) {
        suma += puntos[i][0] * (puntos[i + 1][1] - puntos[i - 1][1]);
    }
    suma += puntos[n - 1][0] * (puntos[0][1] - puntos[n - 2][1]);
    let area_plana = suma.abs() / 2.0;
    let mut suma_x = 0.0;
    let mut suma_z = 0.0;
    if utm {
        for p in puntos {
        suma_x += p[0];
        suma_z += p[2];
        }
        let x_media = suma_x / (n as f64);
        let z_media = suma_z / (n as f64);
        area_plana * corregir_coordenadas_utm(x_media,z_media)
    } else {
        area_plana
    }
}
