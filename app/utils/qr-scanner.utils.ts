/**
 * Utilidades para parsear datos del código QR de carnets de identidad chilenos
 * 
 * Formato esperado del lector QR:
 * httpsÑ~portal.sidiv.registrocivil.cl~docstatus_RUN¿209930897/type¿CEDULA/serial¿5...
 */

export interface CarnetData {
    run: string;              // RUT completo con dígito verificador (ej: 20993089-7)
    documento: string;        // RUT sin guión (ej: 209930897)
    tipo_documento: string;   // Tipo de documento (RUN, Pasaporte, etc.)
    serial: string;           // Número de serie del carnet
    mrz?: string;             // Machine Readable Zone (opcional)
}

/**
 * Parsea la URL del QR del carnet chileno y extrae los datos
 * @param qrData - String completo del QR escaneado
 * @returns Objeto con los datos parseados o null si el formato es inválido
 */
export function parseCarnetQR(qrData: string): CarnetData | null {
    try {
        console.log('Parseando QR:', qrData);

        // Limpiar el string (el lector puede usar caracteres especiales)
        const cleanedData = qrData
            .replace(/Ñ/g, ':')      // Ñ -> :
            .replace(/¿/g, '=')      // ¿ -> =
            .replace(/'/g, '-')      // ' -> -
            .replace(/~/g, '/')      // ~ -> /
            .replace(/_/g, '?');     // _ -> ?

        console.log('QR limpiado:', cleanedData);

        // Extraer parámetros de la URL
        // Buscar RUN con o sin guión
        const runMatch = cleanedData.match(/RUN=([0-9]{7,8}[-]?[0-9kK])/i);
        const typeMatch = cleanedData.match(/type=([A-Z]+)/i);
        const serialMatch = cleanedData.match(/serial=([0-9]+)/i);
        const mrzMatch = cleanedData.match(/mrz=([0-9]+)/i);

        console.log('Matches:', { runMatch, typeMatch, serialMatch, mrzMatch });

        if (!runMatch) {
            console.error('No se pudo extraer el RUN del QR');
            return null;
        }

        let run = runMatch[1];

        // Si el RUN no tiene guión, agregarlo
        if (!run.includes('-') && run.length >= 8) {
            const body = run.slice(0, -1);
            const dv = run.slice(-1);
            run = `${body}-${dv}`;
        }

        const documento = run.replace('-', ''); // Remover guión para el documento
        const type = typeMatch ? typeMatch[1] : 'CEDULA';
        const serial = serialMatch ? serialMatch[1] : '';
        const mrz = mrzMatch ? mrzMatch[1] : undefined;

        // Mapear tipo de documento chileno a los tipos del sistema
        let tipo_documento = 'RUN'; // Por defecto RUN para Chile
        if (type.toUpperCase() === 'CEDULA') {
            tipo_documento = 'RUN';
        } else if (type.toUpperCase() === 'PASAPORTE') {
            tipo_documento = 'Pasaporte';
        }

        const result = {
            run,
            documento,
            tipo_documento,
            serial,
            mrz,
        };

        console.log('Resultado parseado:', result);
        return result;
    } catch (error) {
        console.error('Error al parsear QR del carnet:', error);
        return null;
    }
}

/**
 * Valida que el RUT chileno tenga un formato válido
 * @param rut - RUT con o sin guión
 * @returns true si el formato es válido
 */
export function validateRUT(rut: string): boolean {
    // Limpiar el RUT
    const cleanRut = rut.replace(/[.-]/g, '');

    if (cleanRut.length < 2) return false;

    const body = cleanRut.slice(0, -1);
    const dv = cleanRut.slice(-1).toLowerCase();

    // Validar que el cuerpo sean solo números
    if (!/^[0-9]+$/.test(body)) return false;

    // Calcular dígito verificador
    let sum = 0;
    let multiplier = 2;

    for (let i = body.length - 1; i >= 0; i--) {
        sum += parseInt(body[i]) * multiplier;
        multiplier = multiplier === 7 ? 2 : multiplier + 1;
    }

    const expectedDV = 11 - (sum % 11);
    const calculatedDV = expectedDV === 11 ? '0' : expectedDV === 10 ? 'k' : expectedDV.toString();

    return dv === calculatedDV;
}

/**
 * Formatea un RUT agregando puntos y guión
 * @param rut - RUT sin formato
 * @returns RUT formateado (ej: 20.993.089-7)
 */
export function formatRUT(rut: string): string {
    const cleanRut = rut.replace(/[.-]/g, '');

    if (cleanRut.length < 2) return rut;

    const body = cleanRut.slice(0, -1);
    const dv = cleanRut.slice(-1);

    // Agregar puntos cada 3 dígitos desde la derecha
    const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${formattedBody}-${dv}`;
}
