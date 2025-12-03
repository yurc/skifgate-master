export default {
  methods: {
    showMapMenu(e) {
      this.updatePosition(e)
      this.margin.x = e.containerPoint.x
      this.margin.y = e.containerPoint.y
      this.leaflet.mapMenu = true
      this.leaflet.mapMenuRemove = false
      this.leaflet.mapMenuCard = false
    },
    showMapMenuRemove(e, marker) {
      this.updatePosition(e)
      this.sensorMarker = {
        ...marker
      }
      this.margin.x = e.containerPoint.x
      this.margin.y = e.containerPoint.y
      this.leaflet.mapMenu = false
      this.leaflet.mapMenuRemove = true
      this.leaflet.mapMenuCard = false
    },
    showMapMenuCard(e, marker) {
      const findTerminalSensor = this.getDicts('tsensors').find(link => link.id === marker.id)
      const findTerminal = this.getDicts('terminals').find(
        terminal => terminal.id === findTerminalSensor.id_terminal
      )
      const findSensor = this.getDicts('sensors').find(
        sensor => sensor.id === findTerminalSensor.id_sensor
      )
      const findUnit = this.getDicts('units').find(unit => unit.id === findTerminal.id_unit)

      this.updatePosition(e)
      this.sensorMarker = {
        ...marker,
        text: findTerminalSensor.info,
        name_terminal: findTerminal.name,
        id_terminal: findTerminal.id,
        name_sensor: findSensor.name,
        id_sensor: findSensor.id,
        name_unit: findUnit.name,
        id_unit: findUnit.id
      }
      this.id_marker = marker.id
      this.leaflet.mapMenu = false
      this.leaflet.mapMenuRemove = false
      this.leaflet.mapMenuCard = true
    }
  }
}
