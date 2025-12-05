<template>
  <v-flex md3 sm12 xs12>
    <dict-title :title="`${config.module[component].label} - ${getDicts(component).length}`">
      <v-layout justify-end fill-height>
        <v-layout class="mr-1" justify-end v-if="/dict/.test($route.path)">
          <v-tooltip top>
            <template v-slot:activator="{on}">
              <v-btn
                class="mx-0 my-auto white--text"
                max-height="32"
                max-width="32"
                icon
                active-class="main_color main_color--text"
                :disabled="!$route.params[component]"
                :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                  $route.params[component]
                }`"
                exact
                @click="setNavigation('')"
                v-on="on"
              >
                <v-icon size="19">$build</v-icon>
              </v-btn>
            </template>
            <span>{{ $t('main.forms') }}</span>
          </v-tooltip>

          <v-tooltip top :key="item.tag" v-for="item in getTopBtns">
            <template v-slot:activator="{on}">
              <template v-if="item.tag === 'top-btn-debug'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/debug`"
                  :disabled="item.disabled"
                  @click="setNavigation('debug')"
                  v-on="on"
                >
                  <v-icon size="20">$debug</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-counter'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/consumption?field=${item.field}`"
                  :disabled="item.disabled"
                  @click="setNavigation(`consumption?field=${item.field}`)"
                  v-on="on"
                >
                  <v-icon size="20">$dicts_reports_report</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-reports'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  exact
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/reports?field=${item.field.replace('#', '_')}`"
                  :disabled="item.disabled"
                  @click="setNavigation(`reports?field=${item.field.replace('#', '_')}`)"
                  v-on="on"
                >
                  <v-icon size="20">$dicts_reports_report</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-tables'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  exact
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/tables?field=${item.field}`"
                  :disabled="item.disabled"
                  @click="setNavigation(`tables?field=${item.field}`)"
                  v-on="on"
                >
                  <v-icon size="20">$dicts_reports_report</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-gantt'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  exact
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/gantt`"
                  :disabled="item.disabled"
                  @click="setNavigation(`gantt`)"
                  v-on="on"
                >
                  <v-icon size="20">mdi-waves</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-calendar'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  exact
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/calendar`"
                  :disabled="item.disabled"
                  @click="setNavigation(`calendar`)"
                  v-on="on"
                >
                  <v-icon size="20">mdi-calendar</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-btn-history'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  :to="`/dictionary/${component}/${component.replace(/s$/, '')}_${
                    $route.params[component]
                  }/history?request=${item.field}`"
                  :disabled="item.disabled"
                  @click="setNavigation(`history/?request=${item.field}`)"
                  v-on="on"
                >
                  <v-icon size="20">$history</v-icon>
                </v-btn>
              </template>

              <template v-else-if="item.tag === 'top-button'">
                <v-btn
                  :key="item.tag"
                  class="mx-0 my-auto white--text"
                  max-height="32"
                  max-width="32"
                  icon
                  active-class="main_color main_color--text"
                  :to="item.url"
                  :disabled="item.disabled"
                  @click="setNavigation(item.field)"
                  v-on="on"
                >
                  <v-icon size="20">{{ `$${item.field}` }}</v-icon>
                </v-btn>
              </template>
            </template>
            <span>{{ item.label }}</span>
          </v-tooltip>
        </v-layout>
      </v-layout>
    </dict-title>
    <div class="d-flex overflow-hidden fill-height pt-4">
      <v-card class="d-flex flex-column elevation-0" style="width: 100%; border-radius: 12px; overflow: hidden;">
        <div class="px-3 pt-2 pb-1">
          <v-text-field
            type="search"
            v-model="search"
            color="main_color"
            placeholder="Поиск..."
            outlined
            dense
            hide-details
            class="modern-search"
          >
            <template v-slot:append>
              <v-icon size="18" color="grey">$search</v-icon>
            </template>
          </v-text-field>
        </div>

        <div class="overflow-y-auto dict__body flex-grow-1" ref="dictList">
          <v-card
            class="card__dict"
            :style="getStatusColor(item)"
            :color="getCardColor(item)"
            v-for="item in postItems"
            :ref="item.id"
            :key="item.id"
            @click="$router.push(getRoute(item)).catch((err) => {})"
            active-class="transparent"
            v-ripple="false"
          >
            <dict-info :component="component" :options="item"></dict-info>
          </v-card>
        </div>
      </v-card>
    </div>
  </v-flex>
</template>

<script>
import {mapState, mapGetters} from 'vuex'
import dictInfo from '@/components/custom/dicts/info'
import dictTitle from '@/components/custom/dicts/title'
import searchFilter from '@/mixins/searchFilter'
import dayjs from 'dayjs'

export default {
  components: {
    dictInfo,
    dictTitle,
  },

  mixins: [searchFilter],

  props: {
    component: {
      type: String,
    },
    mobile: {
      type: Boolean,
    },
  },

  data() {
    return {
      search: '',
      fields: {},
    }
  },
  computed: {
    postItems() {
      return this.getDicts(this.component).filter((item) => this.searchFields(item, this.component))
    },
    getTopBtns() {
      return this.config.fields[this.component]
        .filter((field) => field.tag.startsWith('top'))
        .map((item) => {
          const getAdditionalProps = () => {
            if (['master'].includes(item.field)) {
              return {
                url: `/dictionary/${this.component}/${item.field}`,
                disabled: false,
              }
            }

            const component_elem = this.component.replace(/s$/, '')
            return {
              url: `/dictionary/${this.component}/${component_elem}_${
                this.$route.params[this.component]
              }/${item.field}`,
              disabled: !this.$route.params[this.component],
            }
          }

          return {
            ...item,
            ...getAdditionalProps(),
          }
        })
        .sort((a, b) => (a.sort > b.sort ? 1 : -1))
    },
    ...mapState(['auth', 'navigation', 'user_data', 'company_data', 'contracts']),
    ...mapGetters(['getDicts', 'config', 'getOptions']),
  },

  watch: {
    component(dict, prevDict) {
      this.$store.dispatch('getItems', this.component)
      this.search = ''
      this.updateScrollTopOfDict(dict, prevDict)
    },
    'contracts.activeContractId': function () {
      this.$store.dispatch('getItems', this.component)
    },
  },
  created() {
    this.$store.dispatch('getItems', this.component)
  },
  mounted() {
    this.setInitialSearchValue()
  },

  methods: {
    updateScrollTopOfDict(dict, prevDict) {
      const scrollTop = this.$refs?.dictList?.scrollTop ?? 0
      this.$store.commit('UPDATE_SCROLL_TOP_OF_DICT', {
        dict: prevDict,
        scrollTop,
      })

      const navigation = this.navigation[dict]

      this.$nextTick(() => {
        this.$refs.dictList.scrollTop = navigation.scrollTop ?? 0
      })
    },

    setInitialSearchValue() {
      const {search} = this.$route.query
      if (search) {
        this.search = search
      }
    },

    setNavigation(value) {
      const payload = {
        component: this.component,
        value,
      }

      if (value === 'master') return
      this.$store.commit('SET_NAVIGATION_ROUTE', payload)
    },
    getRoute(item) {
      const component_elem = this.component.split('_')[0].replace(/s$/, '')
      if (/^\/reports/.test(this.$route.path)) {
        const path = `/reports/rtable_${this.$route.params.rtables}/${this.component}/${component_elem}_${item.id}?field=reports`
        return path
      }
      const path = `/dictionary/${this.component}/${component_elem.split('_')[0]}_${item.id}/${
        this.navigation[this.component].value
      }`
      return path
    },
    getStatusColor(el) {
      const {field} =
        this.config.fields[this.component].find((config) => config.tag === 'status') ?? {}

      return {
        'border-right': `8px solid ${el.jdata[field] ?? 'transparent'} !important`,
      }
    },

    getCardColor(item) {
      if (this.$route.path.includes(item.id)) {
        return 'report_color'
      }

      if (this.component === 'contracts' && item.date_to) {
        const stateDocValue = item.state_doc
        const diffMonths = dayjs(item.date_to).diff(dayjs(), 'month', true)

        if (diffMonths < 0 && stateDocValue === 'run') {
          // Просрочено
          return 'red lighten-4'
        }
        if (diffMonths < 1 && stateDocValue === 'run') {
          // Разница меньше 1 месяца
          return 'yellow lighten-4'
        }
        if (stateDocValue === 'close') {
          // Контракт выполнен
          return 'green lighten-4'
        }
      }

      return 'transparent'
    },
  },
}
</script>
