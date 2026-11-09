# Zeus PIM: Dynamics → PIM field mapping

235 fields carried over, 71 left out. Review the groups and the left-out list; everything else is mechanical.

- Category tree: Division → Class Group → Category → Sub-Category (the `rit_` tables); each product sits in its deepest filled level.
- Numbers become text fields that only accept numbers: the PIM has no plain number type.
- Prices, costs and currency are left out: pricing is owned by ERP / the pricing module.
- Buyer, sales representative and supplier account point outside the product data, so the PIM keeps their names as text.
- Not carried yet: the Supplier Stock Registration approval stages (they belong in the approval workflow), the raw-material recipe table (0 rows), and Dynamics’ own Product table (64 rows, only linked from Agora).

| Dynamics field | Dynamics name | Dynamics type | PIM field | Group | How |
|---|---|---|---|---|---|
| `zp_product.cr31c_category` | Category | Lookup | `category` select | zeus_classification | choice list from `rit_productcategory` |
| `zp_product.cr744_erpbaseumshortdescription` | ERP Base UM short description | Lookup | `erpbaseumshortdescription` select | logistics | choice list from `cr744_productuommaster` |
| `zp_product.cr744_packagingtype` | Packaging Type | String | `packagingtype` text | zeus_packaging |  |
| `zp_product.rit_othercommoditycode` | Other Commodity Code | String | `othercommoditycode` text | zeus_trade |  |
| `zp_product.zc_application` | Application | Lookup | `application` select | zeus_classification | choice list from `rit_productapplication` |
| `zp_product.zc_category` | Category | Lookup | `zeus_category` select | zeus_classification | choice list from `zp_productcategory` |
| `zp_product.zc_choicestockdepartment` | Stock Department | Picklist | `choicestockdepartment` select | zeus_classification | 17 choices |
| `zp_product.zc_classgroup` | Class Group | Lookup | category tree, level 2 |  |  |
| `zp_product.zc_co2footprintkg` |  CO2 Footprint/Kg | Decimal | `co2footprintkg` text (decimal only) | sustainability |  |
| `zp_product.zc_division` | Division | Lookup | category tree, level 1 |  |  |
| `zp_product.zc_eudrinscope` | EUDR In Scope | Boolean | `eudrinscope` boolean | zeus_compliance |  |
| `zp_product.zc_fcmfoodcontactmaterial` | FCM (Food contact Material) | Boolean | `fcmfoodcontactmaterial` boolean | zeus_compliance |  |
| `zp_product.zc_is_ai_enriched` | Is AI Enriched | Boolean | `is_ai_enriched` boolean | general |  |
| `zp_product.zc_locallanguagedescription` | Local language description | String | `locallanguagedescription` text | general |  |
| `zp_product.zc_materialbreakdownsummary` | Material Breakdown Summary | String | `materialbreakdownsummary` text | sustainability |  |
| `zp_product.zc_materialtype` | Material Type | Lookup | `materialtype` select | zeus_classification | choice list from `rit_productmaterialtype` |
| `zp_product.zc_newcategory` | Category | Lookup | category tree, level 3 |  |  |
| `zp_product.zc_packagingtypeumdescription` | Packaging type (UM description) | Memo | `packagingtypeumdescription` textarea | zeus_packaging |  |
| `zp_product.zc_productspecialattribute` | Product special attribute | Picklist | `productspecialattribute` select | zeus_compliance | 2 choices |
| `zp_product.zc_productthicknessunit` | Unit | Picklist | `productthicknessunit` select | logistics | 4 choices |
| `zp_product.zc_specsheetgeneratingsince` | specsheetgeneratingsince | DateTime | `specsheetgeneratingsince` date | zeus_documents |  |
| `zp_product.zc_subcategory` | Sub-Category  | Lookup | category tree, level 4 |  |  |
| `zp_product.zc_supplieraccountnumber` | Supplier account number | String | `supplieraccountnumber` text | zeus_supplier |  |
| `zp_product.zc_supplierproductcode` | Supplier product code | String | `supplierproductcode` text | zeus_supplier |  |
| `zp_product.zc_supsingleuseplastic` | SUP (Single Use Plastic)  | Boolean | `supsingleuseplastic` boolean | zeus_compliance |  |
| `zp_product.zc_thickunit` | Unit | Picklist | `thickunit` select | logistics | 3 choices |
| `zp_product.zc_uniquestockcode` | Unique Stock Code | String | `uniquestockcode` text | general |  |
| `zp_product.zc_volumebaseum` | Volume (Base UM - M³) | Decimal | `volumebaseum` text (decimal only) | logistics |  |
| `zp_product.zp_affectedbysup` | Affected by Sup | Boolean | `affectedbysup` boolean | zeus_compliance |  |
| `zp_product.zp_attribute_applicablelegislations` | Applicable Legislations and ARA | Memo | `applicablelegislations` textarea | zeus_compliance |  |
| `zp_product.zp_attribute_application` | Application | String | `zeus_application` text | zeus_classification |  |
| `zp_product.zp_attribute_brand` | Brand | String | `zeus_brand` text | zeus_classification |  |
| `zp_product.zp_attribute_capacity` | Capacity | String | `zeus_capacity` text | logistics |  |
| `zp_product.zp_attribute_casedimh` | Case Dim H (MM) | Decimal | `casedimh` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_casediml` | Case Dim L (MM) | Decimal | `casediml` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_casedimw` | Case Dim W (MM) | Decimal | `casedimw` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_casequantity` | Case Quantity | Integer | `casequantity` text (number only) | logistics |  |
| `zp_product.zp_attribute_certifications` | Certifications | Virtual | `zeus_certifications` multiselect | zeus_compliance | 11 choices |
| `zp_product.zp_attribute_color` | Color | String | `zeus_color` text | zeus_classification |  |
| `zp_product.zp_attribute_countryoforigin` | Country of Origin | Lookup | `countryoforigin` select | zeus_trade | choice list from `cr31c_rit_portalorigincountry` |
| `zp_product.zp_attribute_disrequired` | DIS Required | Picklist | `disrequired` select | zeus_compliance | 6 choices |
| `zp_product.zp_attribute_factorylocation` | Factory Location | Lookup | `factorylocation` select | zeus_trade | choice list from `cr31c_rit_portalorigincountry` |
| `zp_product.zp_attribute_grossweight` | Gross Weight (KG) | Decimal | `grossweight` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_highresolutionpic1id` |  | Uniqueidentifier | `highresolutionpic1` image | media | image copied |
| `zp_product.zp_attribute_highresolutionpic2id` |  | Uniqueidentifier | `highresolutionpic2` image | media | image copied |
| `zp_product.zp_attribute_highresolutionpic3id` |  | Uniqueidentifier | `highresolutionpic3` image | media | image copied |
| `zp_product.zp_attribute_highresolutionpic4id` |  | Uniqueidentifier | `highresolutionpic4` image | media | image copied |
| `zp_product.zp_attribute_innerbarcode` | Inner Bar Code | String | `innerbarcode` text | logistics |  |
| `zp_product.zp_attribute_innerspercase` | Inners Per  Case | Integer | `innerspercase` text (number only) | logistics |  |
| `zp_product.zp_attribute_intrastatcommcode` | Intrastat/Commodity Code | Lookup | `intrastatcommcode` select | zeus_trade | choice list from `cr31c_vwportalcommoditycode` |
| `zp_product.zp_attribute_layerquantity` | Layer Quantity | Integer | `layerquantity` text (number only) | logistics |  |
| `zp_product.zp_attribute_netmass` | Net weight (KG) | Decimal | `netmass` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_palletgrossweight` | Pallet Gross Weight (KG) | Decimal | `palletgrossweight` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_palletheight` | Pallet Height (MM) | Integer | `palletheight` text (number only) | logistics |  |
| `zp_product.zp_attribute_palletquantity` | Pallet Quantity | Integer | `palletquantity` text (number only) | logistics |  |
| `zp_product.zp_attribute_portoforigin` | Port of Origin Country | Lookup | `portoforigin` select | zeus_trade | choice list from `cr31c_rit_portalorigincountry` |
| `zp_product.zp_attribute_productdimensionh` | Product Dimension H | Decimal | `productdimensionh` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_productdimensionl` | Product Dimension L | Decimal | `productdimensionl` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_productdimensions` | Product Dimensions | String | `productdimensions` text | logistics |  |
| `zp_product.zp_attribute_productdimensionw` | Product Dimension W | Decimal | `productdimensionw` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_productweight` | Product Weight (g) | Decimal | `productweight` text (decimal only) | logistics |  |
| `zp_product.zp_attribute_quantityperlayer` | Quantity Per Layer | Integer | `quantityperlayer` text (number only) | logistics |  |
| `zp_product.zp_attribute_secondaryport` | Secondary Port | String | `secondaryport` text | zeus_trade |  |
| `zp_product.zp_attribute_sellingunit` | Selling Unit | String | `sellingunit` text | logistics |  |
| `zp_product.zp_attribute_shape` | Shape | String | `shape` text | logistics |  |
| `zp_product.zp_attribute_stockdepartment` | Stock Department | String | `stockdepartment` text | zeus_classification |  |
| `zp_product.zp_attribute_stockunit` | Stock Unit | String | `stockunit` text | logistics |  |
| `zp_product.zp_attribute_supplierbarcode` | Supplier Barcode | String | `supplierbarcode` text | zeus_supplier |  |
| `zp_product.zp_attribute_thickness` | Thickness | String | `thickness` text | logistics |  |
| `zp_product.zp_attribute_umvolume` | UM Volume | String | `umvolume` text | logistics |  |
| `zp_product.zp_attribute_unitspercase` | Units Per Case | Integer | `unitspercase` text (number only) | logistics |  |
| `zp_product.zp_attribute_unitsperinner` | Units Per Inner | String | `unitsperinner` text | logistics |  |
| `zp_product.zp_attribute_zeusbarcode` | Zeus Barcode | String | `zeusbarcode` text | general |  |
| `zp_product.zp_attriibute_excludefromntrastate` | Exclude From Intrastat | Boolean | `excludefromntrastate` boolean | zeus_trade |  |
| `zp_product.zp_buyer` | Buyer | Lookup | `buyer` text | zeus_supplier | Name of the linked systemuser |
| `zp_product.zp_canvasapp` | Canvas App | String | `canvasapp` text | zeus_documents |  |
| `zp_product.zp_categorymanager` | Category Manager | String | `categorymanager` text | zeus_supplier |  |
| `zp_product.zp_cautionstatement` | Caution Statement | String | `cautionstatement` text | zeus_compliance |  |
| `zp_product.zp_complywitheudr` | Comply with EUDR | Boolean | `complywitheudr` boolean | zeus_compliance |  |
| `zp_product.zp_composability` | Composability | String | `composability` text | zeus_classification |  |
| `zp_product.zp_deliveryterms` | Delivery Terms | Picklist | `deliveryterms` select | zeus_trade | 9 choices |
| `zp_product.zp_id` | ID | String | `id` text | general |  |
| `zp_product.zp_infosheetimagefile` | Info Sheet Image File | String | `infosheetimagefile` text | zeus_documents |  |
| `zp_product.zp_infosheetrevno` | Info sheet Rev No | String | `infosheetrevno` text | zeus_documents |  |
| `zp_product.zp_infosheetrevreason` | Info Sheet Rev Reason | String | `infosheetrevreason` text | zeus_documents |  |
| `zp_product.zp_lastreviewdate` | Last Review Date | DateTime | `lastreviewdate` date | zeus_documents |  |
| `zp_product.zp_leadperiod` | Lead Period | Integer | `leadperiod` text (number only) | zeus_supplier |  |
| `zp_product.zp_maximumstock` | Maximum Stock | Double | `maximumstock` text (decimal only) | zeus_cost |  |
| `zp_product.zp_minimumstock` | Minimum Stock | Double | `minimumstock` text (decimal only) | zeus_cost |  |
| `zp_product.zp_modeoftransport_v2` | Mode of Transport | Picklist | `modeoftransport_v2` select | zeus_trade | 9 choices |
| `zp_product.zp_name` | Zeus Stock Code | String | `sku` (existing) |  |  |
| `zp_product.zp_natureoftransaction` | Nature of Transaction | Picklist | `natureoftransaction` select | zeus_trade | 5 choices |
| `zp_product.zp_nextreviewdate` | Next Review Date | DateTime | `nextreviewdate` date | zeus_documents |  |
| `zp_product.zp_packaging_primary_dimensions` | Primary Dimensions | String | `packaging_primary_dimensions` text | zeus_packaging |  |
| `zp_product.zp_packaging_primary_disposal` | Disposal | Virtual | `packaging_primary_disposal` multiselect | zeus_packaging | 3 choices |
| `zp_product.zp_packaging_primary_material` | Primary Material | String | `packaging_primary_material` text | zeus_packaging |  |
| `zp_product.zp_packaging_primary_materialbreakdown` | Primary Material Breakdown | String | `packaging_primary_materialbreakdown` text | zeus_packaging |  |
| `zp_product.zp_packaging_primary_packagingunitweight` | Primary Packaging Unit Weight (g) | String | `packaging_primary_packagingunitweight` text | zeus_packaging |  |
| `zp_product.zp_packaging_primary_virginorrecycled` | Primary Virgin or Recycled | Picklist | `packaging_primary_virginorrecycled` select | zeus_packaging | 2 choices |
| `zp_product.zp_packaging_secondary_dimensions` | Secondary Dimensions | String | `packaging_secondary_dimensions` text | zeus_packaging |  |
| `zp_product.zp_packaging_secondary_disposal` | Disposal | Virtual | `packaging_secondary_disposal` multiselect | zeus_packaging | 3 choices |
| `zp_product.zp_packaging_secondary_material` | Secondary Material | String | `packaging_secondary_material` text | zeus_packaging |  |
| `zp_product.zp_packaging_secondary_materialbreakdown` | Secondary Material Breakdown | String | `packaging_secondary_materialbreakdown` text | zeus_packaging |  |
| `zp_product.zp_packaging_secondary_packagingunitweight` | Secondary Packaging Unit Weight (g) | String | `packaging_secondary_packagingunitweight` text | zeus_packaging |  |
| `zp_product.zp_packaging_secondaryvirginorrecycled` | Secondary Virgin or Recycled | Picklist | `packaging_secondaryvirginorrecycled` select | zeus_packaging | 2 choices |
| `zp_product.zp_packaging_tertiary_dimensions` | Tertiary Dimensions | String | `packaging_tertiary_dimensions` text | zeus_packaging |  |
| `zp_product.zp_packaging_tertiary_disposal` | Disposal | Virtual | `packaging_tertiary_disposal` multiselect | zeus_packaging | 3 choices |
| `zp_product.zp_packaging_tertiary_material` | Tertiary Material | String | `packaging_tertiary_material` text | zeus_packaging |  |
| `zp_product.zp_packaging_tertiary_materialbreakdown` | Tertiary Material Breakdown | String | `packaging_tertiary_materialbreakdown` text | zeus_packaging |  |
| `zp_product.zp_packaging_tertiary_packagingunitweight` | Tertiary Packaging Unit Weight (g) | String | `packaging_tertiary_packagingunitweight` text | zeus_packaging |  |
| `zp_product.zp_packaging_tertiaryvirginorrecycled` | Tertiary Virgin or Recycled | Picklist | `packaging_tertiaryvirginorrecycled` select | zeus_packaging | 2 choices |
| `zp_product.zp_portoforigincity` | Port of Origin | String | `portoforigincity` text | zeus_trade |  |
| `zp_product.zp_prodidv2` | Prod ID | Integer | `prodidv2` text (number only) | general |  |
| `zp_product.zp_productcategory` | Product Category | Lookup | `productcategory` select | zeus_classification | choice list from `zp_productcategory` |
| `zp_product.zp_productclaims` | Product Claims | String | `productclaims` text | zeus_compliance |  |
| `zp_product.zp_productcode` | Product Code | String | `productcode` text | general |  |
| `zp_product.zp_productdescription` | Product Description | Memo | `description` (existing) |  |  |
| `zp_product.zp_productgroup` | Product Group | Lookup | `productgroup` select | zeus_classification | choice list from `zp_productgroup` |
| `zp_product.zp_productheightdimension` | Unit | Picklist | `productheightdimension` select | logistics | 4 choices |
| `zp_product.zp_productinfosheet` | Product Info Sheet | Virtual | `productinfosheet` file | zeus_documents | file copied |
| `zp_product.zp_productionprocess` | Production Process | Memo | `productionprocess` textarea | sustainability |  |
| `zp_product.zp_productlengthdimension` | Unit | Picklist | `productlengthdimension` select | logistics | 4 choices |
| `zp_product.zp_productsubgroup` | Product Sub Group | Lookup | `productsubgroup` select | zeus_classification | choice list from `zp_productsubgroup` |
| `zp_product.zp_productwidthdimension` | Unit | Picklist | `productwidthdimension` select | logistics | 4 choices |
| `zp_product.zp_recorderlevel` | Recorder Level | Double | `recorderlevel` text (decimal only) | zeus_cost |  |
| `zp_product.zp_revisiondate` | Revision Date | DateTime | `revisiondate` date | zeus_documents |  |
| `zp_product.zp_salesperson` | Buyer | Lookup | `salesperson` select | zeus_supplier | choice list from `cr31c_rit_vwportalbuyer` |
| `zp_product.zp_salesrepresentative` | Sales Representative | Lookup | `salesrepresentative` text | zeus_supplier | Name of the linked systemuser |
| `zp_product.zp_sharepointfiles` | Sharepoint Files | String | `sharepointfiles` text | zeus_documents |  |
| `zp_product.zp_sharepointfolder` | SharePoint Folder | String | `sharepointfolder` text | zeus_documents |  |
| `zp_product.zp_specificationsheeturl` | Specification Sheet URL | String | `specificationsheeturl` text | zeus_documents |  |
| `zp_product.zp_status` | Status | Picklist | `zeus_status` select | general | 5 choices |
| `zp_product.zp_stocklongdescription` | Stock Long Description | String | `short_description` (existing) |  |  |
| `zp_product.zp_stockshortdescription` | Stock Short Description | String | `name` (existing) |  |  |
| `zp_product.zp_supplieraccount` | Supplier Account | Lookup | `supplieraccount` text | zeus_supplier | Name of the linked account |
| `zp_product.zp_supplierlocation` | Supplier Location | String | `supplierlocation` text | zeus_supplier |  |
| `zp_product.zp_supplierstockcode` | Supplier Stock Code | String | `supplierstockcode` text | zeus_supplier |  |
| `zp_product.zp_web_acceptedinthemixeddryrecyclablerepak` | Accepted In The Mixed Dry Recyclable - REPAK | Boolean | `web_acceptedinthemixeddryrecyclablerepak` boolean | sustainability |  |
| `zp_product.zp_web_brccertified` | BRC Certified | Boolean | `web_brccertified` boolean | zeus_compliance |  |
| `zp_product.zp_web_complywitherga` | Comply with ERGA | Boolean | `web_complywitherga` boolean | zeus_compliance |  |
| `zp_product.zp_web_complywitheutr` | Comply with EUTR | Boolean | `web_complywitheutr` boolean | zeus_compliance |  |
| `zp_product.zp_web_enviornmentalbreakdown` | Enviornmental Breakdown | Virtual | `web_enviornmentalbreakdown` multiselect | sustainability | 6 choices |
| `zp_product.zp_web_enviornmentalbreakdownothers` | Enviornmental Breakdown others | String | `web_enviornmentalbreakdownothers` text | sustainability |  |
| `zp_product.zp_web_foodallergens` | Food Allergens | Boolean | `web_foodallergens` boolean | zeus_compliance |  |
| `zp_product.zp_web_fscacertified` | FSCA Certified | Boolean | `web_fscacertified` boolean | zeus_compliance |  |
| `zp_product.zp_web_fscmcertified` | FSCM Certified | Boolean | `web_fscmcertified` boolean | zeus_compliance |  |
| `zp_product.zp_web_machinewashable` | Machine Washable | Boolean | `web_machinewashable` boolean | general |  |
| `zp_product.zp_web_microovenfriendly` | Microwave/Oven Friendly? | Boolean | `web_microovenfriendly` boolean | general |  |
| `zp_product.zp_web_pallettype` | Pallet Type | Picklist | `web_pallettype` select | zeus_packaging | 4 choices |
| `zp_product.zp_web_recycledpercentage` | Recycled Percentage | Decimal | `web_recycledpercentage` text (decimal only) | sustainability |  |
| `zp_product.zp_web_sellingasfsc` | Selling As FSC | Boolean | `web_sellingasfsc` boolean | zeus_compliance |  |
| `zp_product.zp_web_shelflifemon` | Shelf Life | Decimal | `web_shelflifemon` text (decimal only) | logistics |  |
| `zp_product.zp_web_shelflifeunit` | Shelf Life Unit | Picklist | `web_shelflifeunit` select | logistics | 3 choices |
| `zp_product.zp_web_spacertified` | SPA Certified | Boolean | `web_spacertified` boolean | zeus_compliance |  |
| `zp_product.zp_web_storagecondition` | Storage Condition | String | `web_storagecondition` text | logistics |  |
| `zp_product.zp_web_technicallyrecycledinireland` | Technically Recyclable in Ireland | Boolean | `web_technicallyrecycledinireland` boolean | sustainability |  |
| `zp_product.zp_web_temperature` | Temperature | String | `web_temperature` text | logistics |  |
| `zp_product.zp_web_tricertified` | TRI Certified | Boolean | `web_tricertified` boolean | zeus_compliance |  |
| `zp_product.zp_web_webcategory` | Web Category | Boolean | `web_webcategory` boolean | zeus_classification |  |
| `zp_product.zp_web_webopenitem` | Web Open Item | Boolean | `web_webopenitem` boolean | zeus_classification |  |
| `zp_product.zp_zeusentity` | Zeus Company | Lookup | `zeusentity` select | zeus_supplier | choice list from `rit_entitymaster` |
| `zp_product.zp_zp_attribute_packagingtype_v2` | Packaging Type | Picklist | `zp_attribute_packagingtype_v2` select | zeus_packaging | 9 choices |
| `zc_agorapim.zc_availableforcustomprint` | Available for Custom print | Boolean | `web_availableforcustomprint` boolean | zeus_web |  |
| `zc_agorapim.zc_canonicaloverride` | canonical override | Boolean | `web_canonicaloverride` boolean | zeus_web |  |
| `zc_agorapim.zc_categorypath` | category path | String | `web_categorypath` text | zeus_web |  |
| `zc_agorapim.zc_coldfoodliquids` | Cold Food/Liquids | Boolean | `web_coldfoodliquids` boolean | zeus_web |  |
| `zc_agorapim.zc_colduse` | Cold Use | Boolean | `web_colduse` boolean | zeus_web |  |
| `zc_agorapim.zc_customfieldcf_available_categories` | custom field:cf_available_categories | String | `web_customfieldcf_available_categories` text | zeus_web |  |
| `zc_agorapim.zc_customfieldcf_delivery_options` | custom field:cf_delivery_options | String | `web_customfieldcf_delivery_options` text | zeus_web |  |
| `zc_agorapim.zc_customfieldcf_specification_url` | custom field:cf_specification_url | String | `web_customfieldcf_specification_url` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasconditionsfield` | customisation 1 : extras : conditions : field | String | `web_customisation1extrasconditionsfield` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasdefault` | customisation 1 : extras : default | String | `web_customisation1extrasdefault` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasmandatory` | customisation 1 : extras : mandatory | String | `web_customisation1extrasmandatory` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasmax` | customisation 1 : extras : max | String | `web_customisation1extrasmax` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasmaxlength` | customisation 1 : extras : max length | String | `web_customisation1extrasmaxlength` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasmaxnumberoffiles` | customisation 1 : extras : max number of files | String | `web_customisation1extrasmaxnumberoffiles` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasmin` | customisation 1 : extras : min | String | `web_customisation1extrasmin` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasonceperaddtobasket` | customisation 1 : extras : once per add to basket | String | `web_customisation1extrasonceperaddtobasket` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extraspattern` | customisation 1 : extras : pattern | String | `web_customisation1extraspattern` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasstep` | customisation 1 : extras : step | String | `web_customisation1extrasstep` text | zeus_web |  |
| `zc_agorapim.zc_customisation1extrasvisibility` | customisation 1 : extras : visibility | String | `web_customisation1extrasvisibility` text | zeus_web |  |
| `zc_agorapim.zc_customisation1label` | customisation 1 : label | String | `web_customisation1label` text | zeus_web |  |
| `zc_agorapim.zc_customisation1listtype` | customisation 1 : list type | String | `web_customisation1listtype` text | zeus_web |  |
| `zc_agorapim.zc_customisation1modifiertype` | customisation 1 : modifier type | String | `web_customisation1modifiertype` text | zeus_web |  |
| `zc_agorapim.zc_customisation1placeholder` | customisation 1 : placeholder | String | `web_customisation1placeholder` text | zeus_web |  |
| `zc_agorapim.zc_customisation1type` | customisation 1 : type | String | `web_customisation1type` text | zeus_web |  |
| `zc_agorapim.zc_customisation1value` | customisation 1 : value | String | `web_customisation1value` text | zeus_web |  |
| `zc_agorapim.zc_customisation1values1name` | customisation 1 : values 1 : name | String | `web_customisation1values1name` text | zeus_web |  |
| `zc_agorapim.zc_customisation1values2name` | customisation 1 : values 2 : name | String | `web_customisation1values2name` text | zeus_web |  |
| `zc_agorapim.zc_customisation1values3name` | customisation 1 : values 3 : name | String | `web_customisation1values3name` text | zeus_web |  |
| `zc_agorapim.zc_defaultvariant` | default variant | String | `web_defaultvariant` text | zeus_web |  |
| `zc_agorapim.zc_freezersafe` | Freezer Safe | Boolean | `web_freezersafe` boolean | zeus_web |  |
| `zc_agorapim.zc_hasserialnumber` | has serial number | Boolean | `web_hasserialnumber` boolean | zeus_web |  |
| `zc_agorapim.zc_hideincategories` | hide in categories | Boolean | `web_hideincategories` boolean | zeus_web |  |
| `zc_agorapim.zc_holdliquids` | Hold Liquids | Boolean | `web_holdliquids` boolean | zeus_web |  |
| `zc_agorapim.zc_hotfoodfriendly` | Hot Food Friendly | Boolean | `web_hotfoodfriendly` boolean | zeus_web |  |
| `zc_agorapim.zc_image1` | image 1 | String | `web_image1` text | zeus_web |  |
| `zc_agorapim.zc_image2` | image 2 | String | `web_image2` text | zeus_web |  |
| `zc_agorapim.zc_image3` | image 3 | String | `web_image3` text | zeus_web |  |
| `zc_agorapim.zc_image4` | image 4 | String | `web_image4` text | zeus_web |  |
| `zc_agorapim.zc_image5` | image 5 | String | `web_image5` text | zeus_web |  |
| `zc_agorapim.zc_image6` | image 6 | String | `web_image6` text | zeus_web |  |
| `zc_agorapim.zc_limitoneperorder` | limit one per order | Boolean | `web_limitoneperorder` boolean | zeus_web |  |
| `zc_agorapim.zc_metadescription` | meta description | Memo | `meta_description` (existing) |  |  |
| `zc_agorapim.zc_metatitle` | meta title | String | `meta_title` (existing) |  |  |
| `zc_agorapim.zc_name` | Name | String | `web_name` text | zeus_web |  |
| `zc_agorapim.zc_onsale` | on sale | Boolean | `web_onsale` boolean | zeus_web |  |
| `zc_agorapim.zc_preorderunavailable` | preorder unavailable | Boolean | `web_preorderunavailable` boolean | zeus_web |  |
| `zc_agorapim.zc_publishdate` | publish date | DateTime | `web_publishdate` date | zeus_web |  |
| `zc_agorapim.zc_slug` | slug | String | `url_key` (existing) |  |  |
| `zc_agorapim.zc_tabbedcontent1content` | tabbed content 1 : content | String | `web_tabbedcontent1content` textarea | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent1name` | tabbed content 1 : name | String | `web_tabbedcontent1name` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent1type` | tabbed content 1 : type | String | `web_tabbedcontent1type` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent2content` | tabbed content 2 : content | String | `web_tabbedcontent2content` textarea | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent2name` | tabbed content 2 : name | String | `web_tabbedcontent2name` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent2type` | tabbed content 2 : type | String | `web_tabbedcontent2type` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent3content` | tabbed content 3 : content | String | `web_tabbedcontent3content` textarea | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent3name` | tabbed content 3 : name | String | `web_tabbedcontent3name` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent3type` | tabbed content 3 : type | String | `web_tabbedcontent3type` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent4content` | tabbed content 4 : content | String | `web_tabbedcontent4content` textarea | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent4name` | tabbed content 4 : name | String | `web_tabbedcontent4name` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent4type` | tabbed content 4 : type | String | `web_tabbedcontent4type` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent5content` | tabbed content 5 : content | String | `web_tabbedcontent5content` textarea | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent5name` | tabbed content 5 : name | String | `web_tabbedcontent5name` text | zeus_web |  |
| `zc_agorapim.zc_tabbedcontent5type` | tabbed content 5 : type | String | `web_tabbedcontent5type` text | zeus_web |  |
| `zc_agorapim.zc_tag1` | tag 1 | String | `web_tag1` text | zeus_web |  |
| `zc_agorapim.zc_tag2` | tag 2 | String | `web_tag2` text | zeus_web |  |
| `zc_agorapim.zc_tag3` | tag 3 | String | `web_tag3` text | zeus_web |  |
| `zc_agorapim.zc_tag4` | tag 4 | String | `web_tag4` text | zeus_web |  |
| `zc_agorapim.zc_tag5` | tag 5 | String | `web_tag5` text | zeus_web |  |
| `zc_agorapim.zc_tag6` | tag 6 | String | `web_tag6` text | zeus_web |  |
| `zc_agorapim.zc_tag7` | tag 7 | String | `web_tag7` text | zeus_web |  |
| `zc_agorapim.zc_usecanonicalurl` | use canonical url | Boolean | `web_usecanonicalurl` boolean | zeus_web |  |
| `zc_agorapim.zc_visible` | visible | Boolean | `web_visible` boolean | zeus_web |  |
| `zp_zeusproductmaterialbreakdown (child rows)` | Material breakdown, one line per material | Table | `materialbreakdown_detail` textarea | sustainability | material · category · % · virgin/recycled · country |

## Left out

| Dynamics field | Dynamics name | Why |
|---|---|---|
| `zp_product.createdby` | Created By | Dynamics system field |
| `zp_product.createdon` | Created On | Dynamics system field |
| `zp_product.createdonbehalfby` | Created By (Delegate) | Dynamics system field |
| `zp_product.importsequencenumber` | Import Sequence Number | Dynamics system field |
| `zp_product.modifiedby` | Modified By | Dynamics system field |
| `zp_product.modifiedon` | Modified On | Dynamics system field |
| `zp_product.modifiedonbehalfby` | Modified By (Delegate) | Dynamics system field |
| `zp_product.overriddencreatedon` | Record Created On | Dynamics system field |
| `zp_product.ownerid` | Owner | Dynamics system field |
| `zp_product.owningbusinessunit` | Owning Business Unit | Dynamics system field |
| `zp_product.owningteam` | Owning Team | Dynamics system field |
| `zp_product.owninguser` | Owning User | Dynamics system field |
| `zp_product.processid` | Process Id | Dynamics system field |
| `zp_product.stageid` | (Deprecated) Stage Id | Dynamics system field |
| `zp_product.statecode` | Status | Dynamics system field |
| `zp_product.statuscode` | Status Reason | Dynamics system field |
| `zp_product.timezoneruleversionnumber` | Time Zone Rule Version Number | Dynamics system field |
| `zp_product.traversedpath` | (Deprecated) Traversed Path | Dynamics system field |
| `zp_product.utcconversiontimezonecode` | UTC Conversion Time Zone Code | Dynamics system field |
| `zp_product.versionnumber` | Version Number | Dynamics system field |
| `zp_product.zc_erpbaseumshortdescription` | (Deprecated)ERP Base UM short description | Marked (Deprecated) in Dynamics |
| `zp_product.zc_sectionheaderdummy` | SectionHeaderDummy | Screen layout helper, holds no data |
| `zp_product.zp_attribute_material` | (Deprecated)Material | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_material1` | (Deprecated)Material 1 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_material2` | (Deprecated)Material 2 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_materialb` | (Deprecated)Material B | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_materialb_1` | (Deprecated)Material B_1 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_materialb_2` | (Deprecated)Material B_2 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_materialb_3` | (Deprecated)Material B_3 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_materrial3` | (Deprecated)Materrial 3 | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_packagingtype` | (Deprecated)Packaging Type | Marked (Deprecated) in Dynamics |
| `zp_product.zp_attribute_sellprice` | Sell Price | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_averagecost` | Average Cost | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_currencycode` | Currency Code | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_currencycostconversion` | Currency Cost Conversion | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_invoiceprice` | Invoice price | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_lastcost` | Last Cost | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_modeoftransport` | (Deprecated)Mode of Transport | Marked (Deprecated) in Dynamics |
| `zp_product.zp_pricepercase` | Price Per Case | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zp_product.zp_prodid` | (Deprecated)ProdID | Marked (Deprecated) in Dynamics |
| `zp_product.zp_productid` | Product | Dynamics system field |
| `zp_product.zp_suppliername` | (Deprecated)Supplier Name | Marked (Deprecated) in Dynamics |
| `zp_product.zp_vaterate` | (Deprecated)Vate Rate | Marked (Deprecated) in Dynamics |
| `zp_product.zp_web_abys` | (Deprecated) AbyS | Marked (Deprecated) in Dynamics |
| `zp_product.zp_web_productclaims` | (Deprecated) Product Claims i.e. Latex Free? | Marked (Deprecated) in Dynamics |
| `zp_product.zp_web_recycled30` | (Deprecated)Recycled30 | Marked (Deprecated) in Dynamics |
| `zc_agorapim.createdby` | Created By | Dynamics system field |
| `zc_agorapim.createdon` | Created On | Dynamics system field |
| `zc_agorapim.createdonbehalfby` | Created By (Delegate) | Dynamics system field |
| `zc_agorapim.importsequencenumber` | Import Sequence Number | Dynamics system field |
| `zc_agorapim.modifiedby` | Modified By | Dynamics system field |
| `zc_agorapim.modifiedon` | Modified On | Dynamics system field |
| `zc_agorapim.modifiedonbehalfby` | Modified By (Delegate) | Dynamics system field |
| `zc_agorapim.overriddencreatedon` | Record Created On | Dynamics system field |
| `zc_agorapim.ownerid` | Owner | Dynamics system field |
| `zc_agorapim.owningbusinessunit` | Owning Business Unit | Dynamics system field |
| `zc_agorapim.owningteam` | Owning Team | Dynamics system field |
| `zc_agorapim.owninguser` | Owning User | Dynamics system field |
| `zc_agorapim.statecode` | Status | Dynamics system field |
| `zc_agorapim.statuscode` | Status Reason | Dynamics system field |
| `zc_agorapim.timezoneruleversionnumber` | Time Zone Rule Version Number | Dynamics system field |
| `zc_agorapim.utcconversiontimezonecode` | UTC Conversion Time Zone Code | Dynamics system field |
| `zc_agorapim.versionnumber` | Version Number | Dynamics system field |
| `zc_agorapim.zc_agorapimid` | Agora PIM | Dynamics system field |
| `zc_agorapim.zc_customisation1pricemodifier` | customisation 1 : price modifier | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zc_agorapim.zc_customisation1values1pricemodifier` | customisation 1 : values 1 : price modifier | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zc_agorapim.zc_customisation1values2pricemodifier` | customisation 1 : values 2 : price modifier | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zc_agorapim.zc_customisation1values3pricemodifier` | customisation 1 : values 3 : price modifier | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zc_agorapim.zc_product` | Product | Join key between Agora PIM and Zeus Product |
| `zc_agorapim.zc_saleprice` | sale price | Pricing is out of scope for the PIM (ERP / pricing module) |
| `zc_agorapim.zc_zeusproduct` | Zeus Product | Join key between Agora PIM and Zeus Product |