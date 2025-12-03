import {Line, mixins} from 'vue-chartjs'

export default {
  extends: Line,

  mixins: [mixins.reactiveProp],

  props: {
    chartData: {
      type: Object,
      default: () => ({})
    },
    options: {
      type: Object,
      default: () => ({})
    }
  },

  mounted() {
    this.renderChart(
      this.chartData,
      Object.assign(this.options, {
        responsive: true,
        maintainAspectRatio: false
      })
    )
  }
}
