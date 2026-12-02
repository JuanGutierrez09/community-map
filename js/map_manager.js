/**
 * Description. A reusable map object able to be used as a separate component
    Should support many different types of spatial data
 *
 * @file   This files defines the Map_Manager class.
 * @author Kevin Worthington
 *
 * @param {Object} properties     The properties passed as a json object specifying:


 */


class Map_Manager {
  constructor(properties) {
    //store all the properties passed
    for (var p in properties){
        this[p]=properties[p]
    }
    // keep track of position on *map* when clicked
    this.click_lat_lng;
    //keep track of position on *page* when clicked
    this.click_x_y;
    //look at the url params to see if they exist and should be used instead
    if (this.params){
        if (this.params.hasOwnProperty('z')){
            this.z = Number(this.params['z'])
        }
         if (this.params.hasOwnProperty('c')){
            var c = this.params['c'].split(',')
            this.lat= Number(c[0])
            this.lng = Number(c[1])
        }

    }else{
        this.params={}
    }
    console_log("Map_Manager params are:", this.params)
    this.layer_clicked=false
    this.selected_feature_id;
    this.highlighted_feature;
    this.highlighted_rect;

   var options ={maxZoom: 19,}//default L.CRS.EPSG3857, messy crs: L.CRS.EPSG4326

    this.map = L.map('map',options).setView([this.lat, this.lng], this.z);

    L.control.locate({"flyTo":true,"initialZoomLevel":19}).addTo(this.map);

    // create a reference to this for use during interaction
    var $this=this

    // this.map.on('click', function(e) {
    //       if ($this.mousedown_time<200){
    //         if ($this.layer_clicked==false){
    //              $this.click_lat_lng = e.latlng
    //              if(typeof(e.containerPoint)!="undefined"){
    //               $this.click_x_y=e.containerPoint
    //              }
    //             $this.map_click_event(e.latlng)
    //         }
    //       }
    //       $this.layer_clicked=false
    // });

    // keep track of time mouse depressed to control click
     this.map.on('mousedown', function () {
           var d = new Date()
           $this.mousedown_start = d.getTime()
     });

     this.map.on('mouseup', function () {
        var d = new Date()
         $this.mousedown_time = d.getTime() - $this.mousedown_start
     });

    // specify popup options
    this.popup_options =
    {
    'className' : 'popup'
    }

    // used during layer selection
    this.selected_layer_id


  this.map.on('load', function(){
    console_log("loaded map!!")
  })

//    L.control.ruler({position: 'topleft',}).addTo(this.map);
//
//    this.add_draw_control()
//    //draw control ref: https://github.com/Leaflet/Leaflet.draw , https://leaflet.github.io/Leaflet.draw/docs/leaflet-draw-latest.html
//     var drawnItems = new L.FeatureGroup();
//     this.map.addLayer(drawnItems);
//     var drawControl = new L.Control.Draw({
//         edit: {
//             featureGroup: drawnItems
//         }
//     });
     //this.map.addControl(drawControl);

    //  var layer_control = L.control.layers(null, {}, {position: 'bottomleft'}).addTo(this.map)
    //  $(".leaflet-control-layers").on( "click mouseover", function() {

    //     $("#map_panel_wrapper").show();
    //  });
     $(".btn-close").on( "click", function() {
        $("#map_panel_wrapper").hide();
     });

    //this.add_legend()

     $this=this;
     this.map.on('draw:created', function (e) {
        console_log("drawn",e)
        // Do whatever else you need to. (save to db, add to map etc)
        drawnItems.addLayer(e.layer);
    });

    this.map.on('draw:edited', function (e) {
      //get bounds str (West, East, North, South)
      var b = drawnItems.getBounds()
     

    });
  this.map.on('zoomend', function() {
     map_manager.zoom_event_handler()
    });
  }


  init() {
    // separate call to add the interactivity to the map so it can call out to the filter_manager

    var $this=this
    this.map.on('dragend', function (e) {
       $this.update_map_pos()

    });
    this.map.on('zoomend', function (e) {
        $this.update_map_pos()

    });
    this.map.on('moveend', function (e) {
        $this.update_map_pos()
    });



    //called on load
    if (this.params && this.params.hasOwnProperty('c')){
        // retain the map url parameters
        $this.update_map_pos(true)
    }
  }

  add_draw_control(){
    L.Control.draw_toggle = L.Control.extend({
        onAdd: function(map) {
          this._container = L.DomUtil.create('div', 'leaflet-bar');
          this._container.classList.add('leaflet-draw-but');
          L.DomEvent.disableClickPropagation(this._container);
          L.DomEvent.on(this._container, 'click', function(){

            if($(".leaflet-draw-toolbar").is(":visible")){
             $(".leaflet-draw-toolbar").hide()
               $(".leaflet-draw-but").removeClass("leaflet-draw-but-active leaflet-draw-clicked")

            }else{
              $(".leaflet-draw-toolbar").show()
              $(".leaflet-draw-but").addClass("leaflet-draw-but-active leaflet-draw-clicked")
            }

          }, this);
          this._choice = false;
          this._defaultCursor = this._map._container.style.cursor;

          return  this._container;
        }
    });

    L.control.draw_toggle = function(opts) {
        return new L.Control.draw_toggle(opts);
    }

    L.control.draw_toggle({ position: 'topleft' }).addTo(this.map);


  }
    set_selected_layer_id(elm){
        var $this= this
        $this.selected_layer_id =$(elm).val();
        // retrigger the click event
        // map_manager.map_click_event()
        //turn off other layer
//         for (var i in layer_manager.layers){
//            var l = layer_manager.layers[i]
//            if (l.id!=$this.selected_layer_id){
//             l.layer_obj.setInteractive(false)
//            }
//         }
    //move the layer in question to the top

    $("#sortable_layers").prepend($("#"+$this.selected_layer_id+"_drag"));
    layer_manager.update_layer_order();
        var layer= layer_manager.get_layer_obj($this.selected_layer_id)




         if ($this.highlighted_feature){
            $this.map.removeLayer($this.highlighted_feature)
         }

         $this.popup_close()
        if(layer.type=="GeoJSON"){
          var ev = document.createEvent("MouseEvent");
          var offset = $("#map").offset()
          var el = document.elementFromPoint(offset.top+$this.click_x_y["y"],offset.left+$this.click_x_y["x"])
            ev.initMouseEvent(
                "click",
                true, true,
                window, null,
                0,0,  offset.left+$this.click_x_y["x"], offset.top+$this.click_x_y["y"], /* coordinates */
                false, false, false, false, /* modifier keys */
                0 /*left*/, null
            );
            el.dispatchEvent(ev);
        }else{
            $this.mousedown_time=0
            $this.map.fireEvent('click',{latlng:map_manager.click_lat_lng })
        }


    }
     get_selected_layer(){
        // start with the last layer (top) if not yet set - check to make use the previous selection still exists
        if (!this.selected_layer_id || !layer_manager.is_on_map(this.selected_layer_id) ){
            if ( layer_manager.layers.length>0){
                this.selected_layer_id=layer_manager.layers[layer_manager.layers.length-1].id
            }else{
                console.log("No layers for you!")
                return
            }

        }
        return layer_manager.get_layer_obj(this.selected_layer_id);
    }
    map_click_event(lat_lng,no_page){
        var $this=this
        if(lat_lng){
            $this.click_lat_lng=lat_lng
        }

        // identify any feature under where the user clicked
        //start by removing the existing feature
        if (this.highlighted_feature) {
          this.map.removeLayer(this.highlighted_feature);
        }


        analytics_manager.track_event("web_map","click","layer_id",this.get_selected_layer()?.id)
        //start by using the first loaded layer
        var layer = this.get_selected_layer()
        console_log("Get selected layer",layer)
        if (!layer){

            return
        }
         // show popup
        this.popup_show();
        var query_base =false
        try{
         var query_base = layer.layer_obj.query()
        }catch(e){

            this.show_popup_details()
            return
        }

        // if the layer is a point - add some wiggle room
        if(layer.type=="esriPMS"){
            query_full=query_base.nearby(this.click_lat_lng, 5)
        }else{
            query_full=query_base.intersects(this.click_lat_lng)

        }
        if (no_page){
            var query_full =query_base
        }else{
            var query_full = query_base.limit(this.limit)
        }
        this.run_query(query_full)


    }
    run_query(_query){
        var $this=this;
        _query.run(function (error, featureCollection) {

          if (error || featureCollection?.features.length==0) {
              console_log("feature query error", error)
              if (error?.message && error.message=='Pagination is not supported.'){
                  $this.map_click_event(false,true)

              }else{
                   try{
                       $this.try_identify()
                  }catch(e){
                         console_log("Error:",e)
                  }

              }


          }else{
              $this.show_popup_details(featureCollection.features)
          }
         });

    }

    try_identify(){

        // for dynamic features services - try identify instead
        var $this=this;
        var layer = this.get_selected_layer()

        try{
            // todo - we may need to identify by a specific layer by adding  ".layers('visible:0')"
            layer.layer_obj.identify().simplify($this.map,1).on($this.map).at(this.click_lat_lng).run(function (error, featureCollection) {

                   $this.show_popup_details(featureCollection?.features)
            });
        }catch(e){
              console_log("identify query error",e)
              $this.show_popup_details()
            throw "no identify";
        return
      }

    }

    show_popup_details(_features){

           var $this =this
           var layer = this.get_selected_layer()
           if(!layer){
                this.popup_close()
                return
           }
           var layer_select_html="<span id='layer_select'>"+ this.show_layer_select(layer.id)+"</span>"
          // make sure at least one feature was identified.
          var  html =""//layer_select_html
          $this.features=_features

          if (typeof(_features)!="undefined" && _features.length > 0) {
            // Add in next and previous buttons
            // show the feature layer

            if (_features.length>1){
              $this.last_click_features=_features
              var prev_link="<a href='javascript:map_manager.show_popup_details_show_num(-1)' id='popup_prev' class='disabled_link'>« "+LANG.IDENTIFY.PREVIOUS+"</a> "
              var next_link=" <a href='javascript:map_manager.show_popup_details_show_num(1)' id='popup_next' class='disabled_link' onclick=''>"+LANG.IDENTIFY.NEXT+" »</a>"
              html += "<span class=''>"+LANG.IDENTIFY.FOUND+" "+_features.length+"</span> <a href='javascript:table_manager.generate_table(map_manager.last_click_features);table_manager.page_start="+_features.length+";table_manager.show_total_records(map_manager.last_click_features.length);$(\"#data_table_spinner\").hide();$(\"#advanced_table_filters\").hide();'>"+LANG.IDENTIFY.SHOW_IN_TABLE+"</a><br/>"
              html += "<table id='popup_control_table'><tr><th>"+prev_link+"</th><th><span class=''>"+LANG.IDENTIFY.SHOWING_RESULT+"</span> <span id='popup_result_num'></span> "+LANG.IDENTIFY.OF+" "+_features.length+"</th><th>"+next_link+"</th></tr></table>"
            }


            html += "<div id='popup_scroll'><table id='props_table'>"
            html+="</table></div>"
            html+= "<a href='javascript:map_manager.map_zoom_event()'>"+LANG.IDENTIFY.ZOOM_TO+"</a><br/>"

            // if we are working with GeoJSON - all sending layer to back
            if (layer.type == 'GeoJSON'){
                html+= "<a id='send_to_back_link' href='javascript:map_manager.send_back_event()'>"+LANG.IDENTIFY.SEND_BACK+"</a><br/>"
            }
             if (layer.type == 'GeoJSON' && layer_manager.layers.length>0){
                html+= "<a id='select_by_shape' href='javascript:map_manager.select_by_shape_event()'>"+LANG.IDENTIFY.SELECT_BY_SHAPE+"</a>"
                html+= "<span id='select_by_shape_span'>"+layer_manager.get_layer_select_html(this.selected_layer_id,false,false,true)+"</span>"
                html+="<br/>"
            }
          } else {
            html = LANG.IDENTIFY.NO_INFORMATION//+"<br/>"+layer_select_html
          }
          //
           setTimeout(function(){
               $("#popup_content").html(html)
                //show the first returned feature
                $this.features =  _features
                if(typeof(_features)!="undefined" && _features?.length > 0){
                    console_log( $this.features,"Delayed")
                    $this.show_popup_details_show_num()
                }

           }, 300);

        }
       show_popup_details_show_num(num){
        if (!num){
            // default setting
            this.result_num=0
        }else{
            this.result_num=this.result_num+num
        }

        this.show_highlight_geo_json(this.features[this.result_num])
        var props= this.features[this.result_num].properties
        var html=''

      for (var p in props){
            if (p != '_id' && p != 'color'&& p != 'image_url' && p != 'slug'){
                var val = "";
                if ($.isArray(props[p])) {
                    for (var v in props[p]){
                        if (props[p][v] != ""){
                            let item = String(props[p][v]);

                            if (p === "image_url") {
                                val += item.image_text() + "<br/>";
                            } else {
                                val += item.hyper_text() + "<br/>";
                            }
                        }
                    }
                } else {
                    let item = String(props[p]);

                    if (p === "image_url") {
                        val = "$$$$$"+item.image_text();
                        console.log(item)
                    } else {
                        val = item.hyper_text();
                    }
                }

                if (val != ""){
                    html += "<tr><td class='td_top'>" + p + "</td><td class='td_bold'>" + val + "</td></tr>";
                }
            }
        }
        $("#props_table").html(html)

        // people: show the card from their page instead of the table (see get_person_card_html in utils.js)
        $("#person_popup").remove()
        $("#props_table").toggle(!props.slug)
        if (props.slug){
            var $this = this, num = this.result_num
            get_person_card_html(props.slug, function(card){
                if ($this.result_num != num || $this.features[num]?.properties !== props) return // moved on
                if (!card){
                    $("#props_table").show()
                }else{
                    // email stays out of the indexed page (spam) but is still shown in the popup
                    var email = props.Email ? "<p class='mb-1'><a href='mailto:" + props.Email + "'>" + props.Email + "</a></p>" : ""
                    // this can run twice for one popup (two lookups both waiting on the same page fetch), so replace, don't add
                    $("#person_popup").remove()
                    $("#popup_scroll").prepend("<div id='person_popup'>" + card + email + "</div>")
                }
            })
        }

        // each person has their own URL, /people/<slug>/ (see set_person_url in utils.js)
        set_person_url(props.slug || null, props.Instructor)
        // update the text
        $("#popup_result_num").html(this.result_num+1)
        //update the controls
         if(this.result_num>0){
            $("#popup_prev").removeClass("disabled_link")
        }else{
            $("#popup_prev").addClass("disabled_link")
        }

        if(this.result_num<this.features.length-1){
            $("#popup_next").removeClass("disabled_link")
        }else{
            $("#popup_next").addClass("disabled_link")
        }
    }
    show_layer_select(_layer_id){
        var trigger_map_click=false
        // triggered when there is an update
         if (typeof(_layer_id)!="undefined"){
            this.selected_layer_id = _layer_id
         }
         // if the _layer_id is not set and the this.selected_layer_id is no longer on the map trigger a new map click with the first layer
         if (!_layer_id || !layer_manager.is_on_map(this.selected_layer_id) ){

            // make sure there are still layers left
            if(layer_manager.layers.length>0){
                this.selected_layer_id=layer_manager.layers[0].id
                trigger_map_click = true
            }else{
                this.popup_close()

                return
            }

        }

        var html = layer_manager.get_layer_select_html(this.selected_layer_id,"map_manager.set_selected_layer_id")
         $("#layer_select").html(html)
         //also return the html for direct injection
         if (trigger_map_click &&  $("#layer_select").length){
            this.map_click_event()

         }
         return html
     }
     popup_show(){

        var $this=this
        var html = '<div id="popup_content"><div class="spinner_wrapper" style="text-align:center"><div class="spinner-border spinner-border-sm" role="status"><span class="sr-only"></span></div></div></div>'

        this.popup= L.popup(this.popup_options)
            .setLatLng(this.click_lat_lng)
            .setContent(html)
            .openOn(this.map)
            .on("remove", function () {
                 $this.show_highlight_geo_json()
                 // popup closed (not just replaced by another one): back to the plain map URL
                 setTimeout(function(){
                     if (!$this.popup || !$this.map.hasLayer($this.popup)){
                         set_person_url(null)
                     }
                 }, 500)
              });

     }
    popup_close(){
        if (this.popup){
            this.map.closePopup();
            if (this.highlighted_feature) {
              this.map.removeLayer(this.highlighted_feature);
            }
        }
        delete this.popup;
    }
    //RECT
     show_highlight_rect(bounds){
        // when a researcher hovers over a resource show the bounds on the map
        if (typeof(this.highlighted_rect) !="undefined"){
            this.hide_highlight_rect();
        }

        this.highlighted_rect = L.rectangle(bounds, {color: "blue", weight: 2,fillColor:"blue",zIndex:1000}).addTo(this.map);


    }
    hide_highlight_rect(){
        if (typeof(this.highlighted_rect) !="undefined"){
            this.map.removeLayer(this.highlighted_rect);
            delete this.highlighted_rect;
        }
    }
    // FEATURE
    show_highlight_geo_json(geo_json){
        var $this=this
        // when a researcher hovers over a resource show the bounds on the map
        if (typeof(this.highlighted_feature) !="undefined"){
            this.hide_highlight_feature();
        }
        if (geo_json?.geometry && geo_json.geometry.type =="Point" || geo_json?.type=="MultiPoint"){
            //special treatment for points
            this.highlighted_feature = L.geoJSON(geo_json, {
              pointToLayer: function (feature, latlng) {
                        return L.marker(latlng, {icon: $this.get_marker_icon()});
                }
            }).addTo(this.map);
        }else{
            this.highlighted_feature =  L.geoJSON(geo_json,{
                style: function (feature) {
                    return {color: "#fff",fillColor:"#fff",fillOpacity:.5};
                }
                }).addTo(this.map);
        }

    }

    get_marker_icon(resource_marker_class){
        if(!resource_marker_class){

            resource_marker_class=""
        }
        // define a default marker
        return L.divIcon({
          className: "marker_div",
          iconAnchor: [0, 8],
          labelAnchor: [-6, 0],
          popupAnchor: [0, -36],
          html: '<span class="marker '+resource_marker_class+'" />'
         })
    }

     hide_highlight_feature(){
        this.map.removeLayer(this.highlighted_feature);
        delete this.highlighted_feature;
    }
    send_back_event(){
       var feature = this.get_selected_layer().layer_obj.getLayer(this.selected_feature_id)
       this.get_selected_layer().layer_obj.getLayer(this.selected_feature_id).bringToBack()
       //todo no showing as disabled
       $("#send_to_back_link").attr("aria-disabled","true")

    }
     select_by_shape_event(){
       var feature;
        if(this.get_selected_layer().layer_obj.getLayer()){
            feature = this.get_selected_layer().layer_obj.getLayer(this.selected_feature_id)

        }else{
            // we need to look over the data

            var data = this.get_selected_layer().layer_obj.data
            var features = data
            if(data?.features){
                features = data.features;
            }
            // determine the id
            for (var i=0;i<features.length;i++){
               // todo this needs to be more robust see table_manager.js line 367
                var object_id = layer_manager.get_object_id(features[i])
                if(this.selected_feature_id==object_id){
                    feature = features[i]
                    break
                }
            }
        }
       //
       console.log("the feature is",feature)

       var layer=layer_manager.get_layer_obj($('#select_by_shape_span select').val())
        if(typeof layer.layer_obj.query === "function"){
                var query_base = layer.layer_obj.query()
                var full_query= query_base['within'](feature.geometry)
                this.run_query(full_query)
            }else{
                // try with turf
               this.turf_search(layer,feature)
            }
    }
    turf_search(_to,_from){
        console.log("try with turf")
        console.log(_from)
         console.log(_to)
        // approach depends on layer type
        var from_layer_type = _from.geometry.type

        var to_layer_type
        if(_to.layer_obj.data[0]?.geometry){
            to_layer_type=_to.layer_obj.data[0].geometry.type
        }else if(_to.layer_obj.data?.features){
            to_layer_type=_to.layer_obj.data.features[0].geometry.type
        }



          console.log(from_layer_type)
         console.log(to_layer_type)
        var geo_result
        if(from_layer_type=="Point" && to_layer_type=="Polygon"){
            var features = _to.layer_obj.data
            var geo_result ={
                  "type": "FeatureCollection",
                  "features": []
                };
            for (var i=0;i<features.length;i++){

                 if(turf.booleanPointInPolygon(_from,features[i])==true){
                    geo_result.features.push(features[i])
                 }
            }

        }else{

             geo_result = turf.pointsWithinPolygon(_to.layer_obj.data, _from);
         }

        this.show_popup_details(geo_result.features)
    }
     map_zoom_event(_bounds){
        var bounds
        if (_bounds){
            bounds=_bounds
        }else{
           bounds=this.highlighted_feature.getBounds()
        }

        var zoom_level = this.map.getBoundsZoom(bounds)
        console.log("The zoom level is ",zoom_level)
        //prevent zooming in too close
        if (zoom_level>19){
            this.map.flyTo(bounds.getCenter(),19);
        }else{
            this.map.flyToBounds(bounds);
        }
//         this.scroll_to_map()
     }
     zoom_rect(bounds){
        this.hide_highlight_rect()
         this.map.flyToBounds(bounds);
          this.scroll_to_map()
     }

     scroll_to_map(){
         $('html, body').animate({
                scrollTop: $("#map").offset().top
            }, 1000);
     }
     //
    update_map_pos(no_save){
        var c = this.map.getCenter()
        this.set_url_params("c",c.lat+","+c.lng)
        this.set_url_params("z",this.map.getZoom())
        if(!no_save){
            save_params()
        }
        // also update the table view if table bounds checked
        table_manager?.bounds_change_handler();
        //update the search results if search results checked
       // filter_manager?.bounds_change_handler();
    }
    move_map_pos(_params){
        var z = Number(_params['z'])
        var c = _params['c'].split(',')
        var lat= Number(c[0])
        var lng = Number(c[1])
        this.map.setView([lat, lng], z, {animation: true});
    }

    set_url_params(type,value){
        // allow or saving details outside of the filter list but
        //added to the json_str when the map changes
        this.params[type]= value

    }
    //
    init_image_map(){
       this.image_map = L.map('image_map', {
          center: [0, 0],
          zoom:  1,
          crs: L.CRS.Simple,
        });

        this.image_map._resetView(this.image_map.getCenter(), this.image_map.getZoom());
        this.add_close_control()
        this.add_load_control()

        //add resize control
        var $this=this
        $("#image_map").resizable({
             handles: "e, w",
             resize: function( event, ui ) {

               $this.update_map_size()
             }
             }
        );
    }
    update_map_size(){
        // make the map fill the difference
        var window_width=$( "#map_wrapper" ).width()
        $("#map").width(window_width-$("#image_map").width()-2)
        this.map.invalidateSize(true)
        this.image_map.invalidateSize(true)
    }
    add_close_control(){
        var $this = this;
        L.Control.save_but = L.Control.extend({
            onAdd: function(map) {
              this._container = L.DomUtil.create('div', '');
              this._container.classList.add('leaflet-close-but');
              L.DomEvent.disableClickPropagation(this._container);
              L.DomEvent.on(this._container, 'click', function(){
                $("#image_map").hide()
                 $("#image_map").width("0");
                $this.update_map_size()
              }, this);
              this._defaultCursor = this._map._container.style.cursor;

              return  this._container;
            }
        });
        L.control.save_but = function(opts) {
            return new L.Control.save_but(opts);
        }

        L.control.save_but({ position: 'topright' }).addTo(this.image_map);
    }
     add_load_control(){
        var $this = this;
        L.Control.save_but = L.Control.extend({
            onAdd: function(map) {
              this._container = L.DomUtil.create('div', '');
              this._container.classList.add('leaflet-spinner');
               this._container.classList.add('spinner-border');
                this._container.classList.add('spinner-border-sm');

              L.DomEvent.disableClickPropagation(this._container);

              this._defaultCursor = this._map._container.style.cursor;

              return  this._container;
            }
        });
        L.control.save_but = function(opts) {
            return new L.Control.save_but(opts);
        }

        L.control.save_but({ position: 'bottomleft' }).addTo(this.image_map);
    }

    add_legend(){
        var header ="<span class='legend_title'>"+"</span>"
        //add custom control
        L.Control.MyControl = L.Control.extend({
          onAdd: function(map) {
            var el = L.DomUtil.create('div', 'legend');
            el.innerHTML = header+'<div id="legend"></div>';
            return el;
          },
          onRemove: function(map) {
            // Nothing to do here
          }
        });

        L.control.myControl = function(opts) {
          return new L.Control.MyControl(opts);
        }

        L.control.myControl({
          position: 'bottomright'
        }).addTo(this.map);


    }
    ////--------------- SPIDER LEG CLUSTERING ON ZOOM OUT --------------
    zoom_event_handler(){
        var currentZoom = map_manager.map.getZoom();
    
        var allActiveMarkers = [];
        Object.keys(section_manager.json_data).forEach(function(sectionId) {
            var section = section_manager.json_data[sectionId];
            
            if (!section.spider_legs) {
                section.spider_legs = L.layerGroup().addTo(map_manager.map);
            }
            section.spider_legs.clearLayers(); 

            if (section.geojson_markers && section.geojson_markers.length > 0) {
                section.geojson_markers.forEach(function(marker) {
                    marker.parentSectionId = sectionId;
                    allActiveMarkers.push(marker);
                });
            }
        });

        if (allActiveMarkers.length === 0) return;

        function setLayerLatLng(layer, latlng) {
            if (typeof layer.setLatLng === 'function') {
                layer.setLatLng(latlng);
            } else if (typeof layer.eachLayer === 'function') {
                layer.eachLayer(function(subLayer) {
                    if (typeof subLayer.setLatLng === 'function') subLayer.setLatLng(latlng);
                });
            }
        }

        function getLayerLatLng(layer) {
            if (typeof layer.getLatLng === 'function') return layer.getLatLng();
            var fallback = null;
            if (typeof layer.eachLayer === 'function') {
                layer.eachLayer(function(subLayer) {
                    if (typeof subLayer.getLatLng === 'function') fallback = subLayer.getLatLng();
                });
            }
            return fallback;
        }
        console.log("the current zoom level is ",currentZoom)
        if (currentZoom >= 17) {
            var globalVisualGroups = []; 

            // Adjust proximity threshold depending on zoom depth
            var proximityThreshold = currentZoom === 14 ? 15 : (currentZoom === 15 ? 25 : 40); 

            allActiveMarkers.forEach(function(geoLayer) {
                var latlng = getLayerLatLng(geoLayer);
                if (!latlng) return;

                if (!geoLayer.trueLatLng) {
                    geoLayer.trueLatLng = latlng;
                }

                var currentPixelPoint = map_manager.map.latLngToLayerPoint(geoLayer.trueLatLng);
                var matchedGroup = null;

                for (var i = 0; i < globalVisualGroups.length; i++) {
                    var distance = currentPixelPoint.distanceTo(globalVisualGroups[i].screenCenter);
                    if (distance < proximityThreshold) {
                        matchedGroup = globalVisualGroups[i];
                        break;
                    }
                }

                if (matchedGroup) {
                    matchedGroup.layers.push(geoLayer);
                } else {
                    globalVisualGroups.push({
                        screenCenter: currentPixelPoint,
                        layers: [geoLayer]
                    });
                }
            });

            globalVisualGroups.forEach(function(group) {
                if (group.layers.length <= 1) {
                    setLayerLatLng(group.layers[0], group.layers[0].trueLatLng);
                    return;
                }

                // Scale down the ring sizes if zoomed out to keep them tight
                var scale = 1.0;
                if (currentZoom === 14) scale = 0.55;
                else if (currentZoom === 15) scale = 0.75;

                group.layers.forEach(function(geoLayer, index) {
                    var radius, angle;

                    // --- CONCENTRIC RING PACKING GEOMETRY ---
                    if (index < 5) {
                        // Ring 1: Up to 5 markers close to center
                        radius = 42 * scale;
                        angle = index * (2 * Math.PI / 5);
                    } else if (index < 12) {
                        // Ring 2: Next 7 markers positioned further out (interleaved angle)
                        radius = 76 * scale;
                        angle = (index - 5) * (2 * Math.PI / 7) + 0.4; 
                    } else if (index < 22) {
                        // Ring 3: Heavy duty overflow handling for massive clusters
                        radius = 110 * scale;
                        angle = (index - 12) * (2 * Math.PI / 10) + 0.2;
                    } else {
                        // Fallback absolute protection spiral if a cluster is somehow > 22
                        radius = (110 + (index - 21) * 12) * scale;
                        angle = index * 0.8;
                    }
                    
                    var newPixelX = group.screenCenter.x + (radius * Math.sin(angle));
                    var newPixelY = group.screenCenter.y + (radius * Math.cos(angle));
                    
                    var newLatLng = map_manager.map.layerPointToLatLng(L.point(newPixelX, newPixelY));

                    setLayerLatLng(geoLayer, newLatLng);

                    var polyline = L.polyline([geoLayer.trueLatLng, newLatLng], {
                        color: '#666',
                        weight: 1.2,
                        dashArray: '4, 4',
                        interactive: false
                    });
                    
                    section_manager.json_data[geoLayer.parentSectionId].spider_legs.addLayer(polyline);
                });
            });

        } else {
            allActiveMarkers.forEach(function(geoLayer) {
                if (geoLayer.trueLatLng) {
                    setLayerLatLng(geoLayer, geoLayer.trueLatLng);
                }
            });
        }
    }
}
 


